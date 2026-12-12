import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { login as loginRequest, me, register as registerRequest } from '../api/auth'
import {
  registerUnauthorizedHandler,
  TOKEN_STORAGE_KEY,
} from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [initialToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY))
  const [user, setUser] = useState(null)
  const [token, setToken] = useState(initialToken)
  const [loading, setLoading] = useState(Boolean(initialToken))

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_STORAGE_KEY)
    setToken(null)
    setUser(null)
  }, [])

  useEffect(
    () => registerUnauthorizedHandler(logout),
    [logout],
  )

  useEffect(() => {
    if (!initialToken) {
      return undefined
    }

    let active = true
    me()
      .then((currentUser) => {
        if (active) {
          setUser(currentUser)
        }
      })
      .catch(() => {
        if (active) {
          logout()
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [initialToken, logout])

  const login = useCallback(async (credentials) => {
    const result = await loginRequest(credentials)
    localStorage.setItem(TOKEN_STORAGE_KEY, result.access_token)
    setToken(result.access_token)
    setUser(result.user)
    return result.user
  }, [])

  const register = useCallback(
    (details) => registerRequest(details),
    [],
  )

  const value = useMemo(
    () => ({
      user,
      token,
      isAdmin: user?.role === 'ADMIN',
      loading,
      login,
      register,
      logout,
    }),
    [user, token, loading, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === null) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
