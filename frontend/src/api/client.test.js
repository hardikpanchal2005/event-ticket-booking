import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  apiRequest,
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
} from './client'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

describe('apiRequest', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('sends a bearer token when one is stored', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'access-token')
    fetch.mockResolvedValue(response({ ok: true }))

    await apiRequest('/api/events')

    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/events'),
      expect.objectContaining({
        headers: expect.objectContaining({
          Authorization: 'Bearer access-token',
        }),
      }),
    )
  })

  it('omits authorization when no token is stored', async () => {
    fetch.mockResolvedValue(response({ ok: true }))

    await apiRequest('/api/events')

    const [, options] = fetch.mock.calls[0]
    expect(options.headers.Authorization).toBeUndefined()
  })

  it('sends a JSON body and content type and parses the response', async () => {
    const payload = { email: 'person@example.com', password: 'secret123' }
    fetch.mockResolvedValue(response({ id: 8 }))

    await expect(
      apiRequest('/api/auth/login', { method: 'POST', body: payload }),
    ).resolves.toEqual({ id: 8 })

    const [, options] = fetch.mock.calls[0]
    expect(options.headers['Content-Type']).toBe('application/json')
    expect(options.body).toBe(JSON.stringify(payload))
  })

  it('throws an ApiError with the response status and detail message', async () => {
    fetch.mockResolvedValue(response({ detail: 'Invalid email or password' }, 401))

    await expect(apiRequest('/api/auth/login')).rejects.toMatchObject({
      name: 'ApiError',
      status: 401,
      message: 'Invalid email or password',
    })
  })

  it('joins validation details into a readable message', async () => {
    fetch.mockResolvedValue(
      response(
        {
          detail: [
            { loc: ['body', 'email'], msg: 'Email is invalid' },
            { loc: ['body', 'password'], msg: 'Password is too short' },
          ],
        },
        422,
      ),
    )

    await expect(apiRequest('/api/auth/register')).rejects.toMatchObject({
      name: 'ApiError',
      status: 422,
      message: 'Email is invalid; Password is too short',
    })
  })

  it('throws a friendly message when the server cannot be reached', async () => {
    fetch.mockRejectedValue(new TypeError('network down'))

    await expect(apiRequest('/api/events')).rejects.toThrow(
      'Cannot reach the server',
    )
  })

  it('calls the registered handler for an authenticated 401 response', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-token')
    fetch.mockResolvedValue(response({ detail: 'Not authenticated' }, 401))
    const onUnauthorized = vi.fn()
    const unregister = registerUnauthorizedHandler(onUnauthorized)

    await expect(apiRequest('/api/auth/me')).rejects.toBeInstanceOf(ApiError)

    expect(onUnauthorized).toHaveBeenCalledOnce()
    unregister()
  })

  it('returns null for a 204 response', async () => {
    fetch.mockResolvedValue(response(null, 204))

    await expect(apiRequest('/api/bookings/1/cancel', { method: 'POST' })).resolves
      .toBeNull()
  })
})
