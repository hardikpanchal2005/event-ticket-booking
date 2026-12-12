import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addSeats,
  createEvent,
  deleteEvent,
  listEvents,
  searchEvents,
  updateEvent,
} from './events'

function response(data) {
  return {
    ok: true,
    status: 200,
    json: vi.fn().mockResolvedValue(data),
  }
}

describe('event API', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists events without filters', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])))

    await listEvents()

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events$/),
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('searches with only filled filters', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])))

    await searchEvents({
      name: 'Jazz',
      venue: '',
      category: 'concert',
      date_from: '2026-12-20',
      date_to: '',
    })

    const [url] = fetch.mock.calls[0]
    expect(url).toContain('/api/events/search?')
    expect(url).toContain('name=Jazz')
    expect(url).toContain('category=concert')
    expect(url).toContain('date_from=2026-12-20')
    expect(url).not.toContain('venue=')
    expect(url).not.toContain('date_to=')
  })

  it.each([
    ['750', '75000'],
    ['99.5', '9950'],
  ])('converts rupees %s to paise %s', async (rupees, paise) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])))

    await searchEvents({ min_price: rupees })

    expect(fetch.mock.calls[0][0]).toContain(`min_price=${paise}`)
  })

  it('creates an event with the payload', async () => {
    const payload = { code: 'FEST-1', name: 'Spring Festival' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ id: 1 })))

    await createEvent(payload)

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    )
  })

  it('updates an event with PUT', async () => {
    const payload = { code: 'FEST-1', name: 'Spring Festival' }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ id: 5 })))

    await updateEvent(5, payload)

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/5$/),
      expect.objectContaining({
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    )
  })

  it('deletes an event and returns null for a 204 response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 204, json: vi.fn() }),
    )

    await expect(deleteEvent(5)).resolves.toBeNull()

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/5$/),
      expect.objectContaining({ method: 'DELETE' }),
    )
  })

  it('adds seats with a POST payload', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ id: 5 })))

    await addSeats(5, 6)

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/5\/add-seats$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ seats: 6 }),
      }),
    )
  })
})
