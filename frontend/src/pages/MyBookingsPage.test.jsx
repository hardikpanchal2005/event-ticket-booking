import { AuthProvider } from '../context/AuthContext'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import MyBookingsPage from './MyBookingsPage'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function makeBooking(overrides = {}) {
  return {
    id: 21,
    tickets: 2,
    total_price_paise: 125050,
    booked_at: '2026-12-10T12:30:00Z',
    status: 'CONFIRMED',
    can_cancel: true,
    event: {
      id: 8,
      code: 'JAZZ-8',
      name: 'Evening Jazz',
      venue: 'City Hall',
      starts_at: '2026-12-20T19:00:00Z',
    },
    ...overrides,
  }
}

function makeBookings() {
  return [
    makeBooking(),
    makeBooking({
      id: 22,
      status: 'CANCELLED',
      can_cancel: false,
      event: {
        id: 9,
        code: 'PLAY-9',
        name: 'Winter Play',
        venue: 'Grand Theatre',
        starts_at: '2026-12-28T19:00:00Z',
      },
    }),
    makeBooking({
      id: 23,
      can_cancel: false,
      event: {
        id: 10,
        code: 'PAST-10',
        name: 'Summer Showcase',
        venue: 'Open Air Stage',
        starts_at: '2020-06-10T19:00:00Z',
      },
    }),
  ]
}

function renderPage() {
  return render(
    <AuthProvider>
      <MemoryRouter>
        <MyBookingsPage />
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('MyBookingsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('shows a spinner and then the bookings', async () => {
    let resolveResponse
    vi.stubGlobal(
      'fetch',
      vi.fn(
        () =>
          new Promise((resolve) => {
            resolveResponse = resolve
          }),
      ),
    )

    renderPage()

    expect(screen.getByRole('status')).toBeInTheDocument()
    resolveResponse(response(makeBookings()))
    expect(await screen.findByText('Evening Jazz')).toBeInTheDocument()
  })

  it('shows the empty state with a link to events', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])))

    renderPage()

    expect(await screen.findByText('You have no bookings yet')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /explore events/i })).toHaveAttribute(
      'href',
      '/events',
    )
  })

  it('shows an error and retries the request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response({ detail: 'Unable to load bookings' }, 503))
      .mockResolvedValueOnce(response(makeBookings()))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Unable to load bookings',
    )
    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(await screen.findByText('Evening Jazz')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('filters bookings and displays the matching counts', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response(makeBookings())))

    renderPage()
    await screen.findByText('Evening Jazz')

    expect(screen.getByRole('button', { name: /all 3/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /upcoming 1/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cancelled 1/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /past 1/i })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /cancelled 1/i }))
    expect(screen.getByText('Winter Play')).toBeInTheDocument()
    expect(screen.queryByText('Evening Jazz')).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /past 1/i }))
    expect(screen.getByText('Summer Showcase')).toBeInTheDocument()
    expect(screen.queryByText('Winter Play')).not.toBeInTheDocument()
  })

  it('cancels a booking, updates its card and shows success', async () => {
    const user = userEvent.setup()
    const booking = makeBooking()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([booking]))
      .mockResolvedValueOnce(response({ ...booking, status: 'CANCELLED', can_cancel: false }))
    vi.stubGlobal('fetch', fetchMock)

    renderPage()
    await screen.findByText('Evening Jazz')
    await user.click(screen.getByRole('button', { name: /cancel booking/i }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }))

    expect(await screen.findByText('Booking cancelled successfully')).toBeInTheDocument()
    const bookingCard = screen
      .getByRole('heading', { name: 'Evening Jazz' })
      .closest('article')
    expect(within(bookingCard).getByText('Cancelled')).toBeInTheDocument()
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('shows a conflict message and refetches when cancellation fails', async () => {
    const user = userEvent.setup()
    const booking = makeBooking()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([booking]))
      .mockResolvedValueOnce(response({ detail: 'Booking is already cancelled' }, 409))
      .mockResolvedValueOnce(response([{ ...booking, status: 'CANCELLED', can_cancel: false }]))
    vi.stubGlobal('fetch', fetchMock)

    renderPage()
    await screen.findByText('Evening Jazz')
    await user.click(screen.getByRole('button', { name: /cancel booking/i }))
    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Booking is already cancelled',
    )
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3))
    const bookingCard = screen
      .getByRole('heading', { name: 'Evening Jazz' })
      .closest('article')
    expect(within(bookingCard).getByText('Cancelled')).toBeInTheDocument()
  })
})
