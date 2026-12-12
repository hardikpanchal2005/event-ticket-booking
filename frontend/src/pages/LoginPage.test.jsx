import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import LoginPage from './LoginPage'
import { MemoryRouter, Route, Routes } from 'react-router-dom'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function renderLoginPage() {
  return render(
    <MemoryRouter initialEntries={['/login']}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/events" element={<p>Events page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('LoginPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('renders labelled email and password fields and a submit button', () => {
    renderLoginPage()

    expect(screen.getByLabelText(/email/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument()
  })

  it('shows the server error on an unsuccessful login', async () => {
    fetch.mockResolvedValue(
      response({ detail: 'Invalid email or password' }, 401),
    )
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText(/email/i), 'taylor@example.com')
    await user.type(screen.getByLabelText(/password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Invalid email or password',
    )
  })

  it('disables the submit button while login is in progress', async () => {
    let resolveFetch
    fetch.mockReturnValue(new Promise((resolve) => {
      resolveFetch = resolve
    }))
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText(/email/i), 'taylor@example.com')
    await user.type(screen.getByLabelText(/password/i), 'password123')
    const button = screen.getByRole('button', { name: /sign in/i })
    await user.click(button)

    expect(button).toBeDisabled()
    resolveFetch(
      response({
        access_token: 'access-token',
        token_type: 'bearer',
        user: { id: 1, name: 'Taylor', email: 'taylor@example.com', role: 'USER' },
      }),
    )
    await waitFor(() => expect(screen.getByText('Events page')).toBeInTheDocument())
  })

  it('navigates to events after successful login', async () => {
    fetch.mockResolvedValue(
      response({
        access_token: 'access-token',
        token_type: 'bearer',
        user: { id: 1, name: 'Taylor', email: 'taylor@example.com', role: 'USER' },
      }),
    )
    const user = userEvent.setup()
    renderLoginPage()

    await user.type(screen.getByLabelText(/email/i), 'taylor@example.com')
    await user.type(screen.getByLabelText(/password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /sign in/i }))

    expect(await screen.findByText('Events page')).toBeInTheDocument()
  })
})
