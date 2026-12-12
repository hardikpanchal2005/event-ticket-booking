import { AuthProvider } from '../context/AuthContext'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AdminPage from './AdminPage'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function makeEvent(overrides = {}) {
  return {
    id: 7,
    code: 'FEST-7',
    name: 'Spring Festival',
    venue: 'City Hall',
    category: 'concert',
    starts_at: '2027-01-15T19:00:00Z',
    price_paise: 75000,
    seats_available: 24,
    ...overrides,
  }
}

function renderAdminPage() {
  return render(
    <AuthProvider>
      <MemoryRouter>
        <AdminPage />
      </MemoryRouter>
    </AuthProvider>,
  )
}

describe('AdminPage', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('lists upcoming events and the explanatory note', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([makeEvent()])))

    renderAdminPage()

    const table = await screen.findByRole('table')
    expect(within(table).getByText('Spring Festival')).toBeInTheDocument()
    expect(screen.getByText('Only upcoming events are listed.')).toBeInTheDocument()
    expect(within(table).getByText('FEST-7')).toBeInTheDocument()
  })

  it('creates an event and refetches the list', async () => {
    const user = userEvent.setup()
    const event = makeEvent({ id: 8, name: 'New Festival' })
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([]))
      .mockResolvedValueOnce(response(event, 201))
      .mockResolvedValueOnce(response([event]))
    vi.stubGlobal('fetch', fetchMock)

    renderAdminPage()
    await screen.findByText(/No upcoming events/i)
    await user.click(screen.getAllByRole('button', { name: /new event/i })[0])
    await user.type(screen.getByLabelText(/event code/i), 'FEST-8')
    await user.type(screen.getByLabelText(/event name/i), 'New Festival')
    await user.type(screen.getByLabelText(/venue/i), 'City Hall')
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert')
    await user.type(screen.getByLabelText(/date and time/i), '2027-02-01T19:00')
    await user.type(screen.getByLabelText(/price in rupees/i), '750')
    await user.type(screen.getByLabelText(/available seats/i), '24')
    await user.click(screen.getByRole('button', { name: /create event/i }))

    const table = await screen.findByRole('table')
    expect(within(table).getByText('New Festival')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/created/i)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('edits an event with PUT and refreshes the list', async () => {
    const user = userEvent.setup()
    const event = makeEvent()
    const updatedEvent = { ...event, name: 'Updated Festival' }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([event]))
      .mockResolvedValueOnce(response(updatedEvent))
      .mockResolvedValueOnce(response([updatedEvent]))
    vi.stubGlobal('fetch', fetchMock)

    renderAdminPage()
    const table = await screen.findByRole('table')
    const row = within(table).getByRole('row', { name: /Spring Festival/ })
    await user.click(within(row).getByRole('button', { name: 'Edit Spring Festival' }))
    const nameInput = screen.getByLabelText(/event name/i)
    await user.clear(nameInput)
    await user.type(nameInput, 'Updated Festival')
    await user.click(screen.getByRole('button', { name: /save changes/i }))

    expect(within(await screen.findByRole('table')).getByText('Updated Festival')).toBeInTheDocument()
    expect(fetchMock.mock.calls[1][1]).toEqual(
      expect.objectContaining({ method: 'PUT' }),
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('adds seats and refreshes the displayed count', async () => {
    const user = userEvent.setup()
    const event = makeEvent()
    const updatedEvent = { ...event, seats_available: 29 }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([event]))
      .mockResolvedValueOnce(response(updatedEvent))
      .mockResolvedValueOnce(response([updatedEvent]))
    vi.stubGlobal('fetch', fetchMock)

    renderAdminPage()
    const table = await screen.findByRole('table')
    const row = within(table).getByRole('row', { name: /Spring Festival/ })
    await user.click(within(row).getByRole('button', { name: 'Add seats to Spring Festival' }))
    await user.type(screen.getByLabelText(/seats to add/i), '5')
    await user.click(screen.getByRole('button', { name: 'Add seats' }))

    expect(within(await screen.findByRole('table')).getByText('29')).toBeInTheDocument()
    expect(fetchMock.mock.calls[1][1]).toEqual(
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ seats: 5 }),
      }),
    )
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('confirms deletion and removes the event after refetch', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([makeEvent()]))
      .mockResolvedValueOnce({ ok: true, status: 204, json: vi.fn() })
      .mockResolvedValueOnce(response([]))
    vi.stubGlobal('fetch', fetchMock)

    renderAdminPage()
    const table = await screen.findByRole('table')
    const row = within(table).getByRole('row', { name: /Spring Festival/ })
    await user.click(within(row).getByRole('button', { name: 'Delete Spring Festival' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Delete event' }))

    expect(await screen.findByText(/No upcoming events/i)).toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(/deleted/i)
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('shows the server conflict if the event has bookings', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response([makeEvent()]))
      .mockResolvedValueOnce(
        response({ detail: 'Event has bookings and cannot be deleted' }, 409),
      )
    vi.stubGlobal('fetch', fetchMock)

    renderAdminPage()
    const table = await screen.findByRole('table')
    const row = within(table).getByRole('row', { name: /Spring Festival/ })
    await user.click(within(row).getByRole('button', { name: 'Delete Spring Festival' }))
    await user.click(screen.getByRole('button', { name: 'Delete event' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event has bookings and cannot be deleted',
    )
  })

  it('shows an empty state when there are no events', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])))

    renderAdminPage()

    expect(await screen.findByText(/No upcoming events/i)).toBeInTheDocument()
  })

  it('shows an error and retries a failed list request', async () => {
    const user = userEvent.setup()
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(response({ detail: 'Service unavailable' }, 503))
      .mockResolvedValueOnce(response([makeEvent()]))
    vi.stubGlobal('fetch', fetchMock)

    renderAdminPage()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Service unavailable',
    )
    await user.click(screen.getByRole('button', { name: /retry/i }))
    expect(within(await screen.findByRole('table')).getByText('Spring Festival')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })
})
