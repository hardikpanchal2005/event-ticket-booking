import { AuthProvider } from '../context/AuthContext'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import EventsPage from './EventsPage'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function makeEvent(overrides = {}) {
  return {
    id: 5,
    code: 'JAZZ-5',
    name: 'Evening Jazz',
    venue: 'City Hall',
    category: 'concert',
    starts_at: new Date(Date.now() + 86400000).toISOString(),
    price_paise: 50000,
    seats_available: 12,
    ...overrides,
  }
}

function renderPage() {
  return render(
    <AuthProvider>
      <MemoryRouter>
        <EventsPage />
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('EventsPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('shows a loading indicator then the event list', async () => {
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
    resolveResponse(response([makeEvent()]))
    expect(await screen.findByText('Evening Jazz')).toBeInTheDocument()
  })

  it('shows an empty state and clears filters', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn().mockResolvedValue(response([]))
    vi.stubGlobal('fetch', fetchMock)

    renderPage()

    expect(await screen.findByText('No events match your filters')).toBeInTheDocument()
    const nameFilter = screen.getByLabelText(/event name/i)
    await user.type(nameFilter, 'No match')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2))

    await user.click(screen.getByRole('button', { name: /clear filters/i }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3))
    expect(screen.getByLabelText(/event name/i)).toHaveValue('')
    expect(fetchMock).toHaveBeenLastCalledWith(
      expect.stringMatching(/\/api\/events$/),
      expect.any(Object),
    )
  })

  it('shows errors and retries the failed request', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response({ detail: 'Server unavailable' }, 503))
      .mockResolvedValueOnce(response([makeEvent()]))
    vi.stubGlobal('fetch', fetchMock)
    const user = userEvent.setup()

    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent('Server unavailable')
    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(await screen.findByText('Evening Jazz')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('searches with filters and books two tickets before refreshing', async () => {
    const user = userEvent.setup()
    const event = makeEvent()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([event]))
      .mockResolvedValueOnce(response([event]))
      .mockResolvedValueOnce(response({ id: 71 }, 201))
      .mockResolvedValueOnce(
        response([makeEvent({ seats_available: event.seats_available - 2 })]),
      )
    vi.stubGlobal('fetch', fetchMock)

    renderPage()
    await screen.findByText('Evening Jazz')
    fetchMock.mockClear()

    await user.type(screen.getByLabelText(/event name/i), 'Jazz')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1))
    expect(fetchMock.mock.calls[0][0]).toContain('/api/events/search?name=Jazz')

    await user.click(screen.getByRole('button', { name: 'Book tickets' }))
    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    await user.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Booked 2 tickets for Evening Jazz',
    )
    expect(await screen.findByText('Only 10 left')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(3)
    expect(fetchMock.mock.calls[1][1]).toEqual(
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
      }),
    )
  })
})
