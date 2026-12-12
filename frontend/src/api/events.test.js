import { afterEach, describe, expect, it, vi } from 'vitest'
import { listEvents, searchEvents } from './events'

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
})
