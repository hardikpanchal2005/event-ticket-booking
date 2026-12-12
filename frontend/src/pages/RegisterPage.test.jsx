import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AuthProvider } from '../context/AuthContext'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import RegisterPage from './RegisterPage'

function response(data, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function renderRegisterPage() {
  return render(
    <MemoryRouter initialEntries={['/register']}>
      <AuthProvider>
        <Routes>
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/events" element={<p>Events page</p>} />
        </Routes>
      </AuthProvider>
    </MemoryRouter>,
  )
}

describe('RegisterPage', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.stubGlobal('fetch', vi.fn())
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('validates required name, email, password length, and confirmation', async () => {
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/email/i), 'not-an-email')
    await user.type(screen.getByLabelText(/^password$/i), 'short')
    await user.type(screen.getByLabelText(/confirm password/i), 'different')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(screen.getByText(/name is required/i)).toBeInTheDocument()
    expect(screen.getByText(/enter a valid email/i)).toBeInTheDocument()
    expect(screen.getByText(/at least 8 characters/i)).toBeInTheDocument()
    expect(screen.getByText(/passwords do not match/i)).toBeInTheDocument()
    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows the server message when the email is already registered', async () => {
    fetch.mockResolvedValue(
      response({ detail: 'Email already registered' }, 409),
    )
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/name/i), 'Taylor Guest')
    await user.type(screen.getByLabelText(/email/i), 'taylor@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password123')
    await user.type(screen.getByLabelText(/confirm password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Email already registered',
    )
  })

  it('registers, logs in, and navigates to events', async () => {
    fetch
      .mockResolvedValueOnce(
        response({
          id: 4,
          name: 'Taylor Guest',
          email: 'taylor@example.com',
          role: 'USER',
        }, 201),
      )
      .mockResolvedValueOnce(
        response({
          access_token: 'new-token',
          token_type: 'bearer',
          user: {
            id: 4,
            name: 'Taylor Guest',
            email: 'taylor@example.com',
            role: 'USER',
          },
        }),
      )
    const user = userEvent.setup()
    renderRegisterPage()

    await user.type(screen.getByLabelText(/name/i), 'Taylor Guest')
    await user.type(screen.getByLabelText(/email/i), 'taylor@example.com')
    await user.type(screen.getByLabelText(/^password$/i), 'password123')
    await user.type(screen.getByLabelText(/confirm password/i), 'password123')
    await user.click(screen.getByRole('button', { name: /create account/i }))

    expect(await screen.findByText('Events page')).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch.mock.calls[0][0]).toContain('/api/auth/register')
    expect(fetch.mock.calls[1][0]).toContain('/api/auth/login')
  })
})
