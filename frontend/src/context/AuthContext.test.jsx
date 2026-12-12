import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { TOKEN_STORAGE_KEY } from '../api/client'
import { AuthProvider } from './AuthContext'
import { useAuth } from './useAuth'

const user = { id: 12, name: 'Taylor Guest', email: 'taylor@example.com', role: 'USER' }
const admin = { ...user, role: 'ADMIN' }

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function wrapper({ children }) {
  return <AuthProvider>{children}</AuthProvider>
}

describe('AuthContext', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('stores the token and user after login', async () => {
    const tokenResponse = {
      access_token: 'new-access-token',
      token_type: 'bearer',
      user,
    }
    fetch.mockResolvedValue(response(tokenResponse))
    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      await result.current.login({
        email: user.email,
        password: 'password123',
      })
    })

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBe('new-access-token')
    expect(result.current.user).toEqual(user)
    expect(result.current.token).toBe('new-access-token')
  })

  it('clears the token and user on logout', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'stored-token')
    fetch.mockResolvedValue(response(user))
    const { result } = renderHook(() => useAuth(), { wrapper })
    await waitFor(() => expect(result.current.user).toEqual(user))

    act(() => result.current.logout())

    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(result.current.user).toBeNull()
    expect(result.current.token).toBeNull()
  })

  it('restores the user from a stored token on load', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'stored-token')
    fetch.mockResolvedValue(response(user))

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.user).toEqual(user))
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/me'),
      expect.any(Object),
    )
    expect(result.current.loading).toBe(false)
  })

  it('clears a stored token rejected by the server', async () => {
    localStorage.setItem(TOKEN_STORAGE_KEY, 'expired-token')
    fetch.mockResolvedValue(response({ detail: 'Not authenticated' }, 401))

    const { result } = renderHook(() => useAuth(), { wrapper })

    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(localStorage.getItem(TOKEN_STORAGE_KEY)).toBeNull()
    expect(result.current.user).toBeNull()
    expect(result.current.token).toBeNull()
  })

  it('reflects whether the authenticated user is an admin', async () => {
    fetch.mockResolvedValue(response({ access_token: 'admin-token', user: admin }))
    const { result } = renderHook(() => useAuth(), { wrapper })

    await act(async () => {
      await result.current.login({ email: admin.email, password: 'password123' })
    })

    expect(result.current.isAdmin).toBe(true)
  })
})
