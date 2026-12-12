import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelBooking, listMyBookings } from './bookings'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

describe('booking API', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('lists the current user bookings', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response([])))

    await listMyBookings()

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/bookings\/me$/),
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('posts a cancellation request for a booking', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ id: 21 })))

    await cancelBooking(21)

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/bookings\/21\/cancel$/),
      expect.objectContaining({ method: 'POST' }),
    )
  })
})
