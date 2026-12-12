import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import AdminRoute from './AdminRoute'
import ProtectedRoute from './ProtectedRoute'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function renderProtectedPath(path, element) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<p>Login screen</p>} />
          <Route path="/events" element={<p>Events screen</p>} />
          <Route path="/private" element={element} />
          <Route path="/admin" element={element} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('route guards', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('redirects a logged-out visitor to login', async () => {
    renderProtectedPath(
      '/private',
      <ProtectedRoute>
        <p>Private screen</p>
      </ProtectedRoute>,
    )

    expect(await screen.findByText('Login screen')).toBeInTheDocument()
  })

  it('redirects a normal user away from the admin route', async () => {
    localStorage.setItem('evently_access_token', 'user-token')
    fetch.mockResolvedValue(
      response({
        id: 4,
        name: 'Taylor Guest',
        email: 'taylor@example.com',
        role: 'USER',
      }),
    )
    renderProtectedPath(
      '/admin',
      <AdminRoute>
        <p>Admin screen</p>
      </AdminRoute>,
    )

    expect(await screen.findByText('Events screen')).toBeInTheDocument()
  })

  it('renders the admin route for an administrator', async () => {
    localStorage.setItem('evently_access_token', 'admin-token')
    fetch.mockResolvedValue(
      response({
        id: 5,
        name: 'Site Admin',
        email: 'admin@example.com',
        role: 'ADMIN',
      }),
    )
    renderProtectedPath(
      '/admin',
      <AdminRoute>
        <p>Admin screen</p>
      </AdminRoute>,
    )

    expect(await screen.findByText('Admin screen')).toBeInTheDocument()
  })
})
