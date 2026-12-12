import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EventFormDialog from './EventFormDialog'

function futureLocalDate() {
  const date = new Date(Date.now() + 86400000)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function response(data, status = 201) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

async function fillValidForm(user) {
  await user.type(screen.getByLabelText(/event code/i), 'FEST-1')
  await user.type(screen.getByLabelText(/event name/i), 'Spring Festival')
  await user.type(screen.getByLabelText(/venue/i), 'City Hall')
  await user.selectOptions(screen.getByLabelText(/category/i), 'concert')
  await user.type(screen.getByLabelText(/date and time/i), futureLocalDate())
  await user.type(screen.getByLabelText(/price in rupees/i), '750')
  await user.type(screen.getByLabelText(/available seats/i), '100')
}

describe('EventFormDialog', () => {
  it('shows field errors and skips the API for invalid values', async () => {
    const user = userEvent.setup()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    render(<EventFormDialog onClose={vi.fn()} onSaved={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: /create event/i }))

    expect(screen.getByText('Event code is required')).toBeInTheDocument()
    expect(screen.getByText('Event name is required')).toBeInTheDocument()
    expect(screen.getByLabelText(/event code/i)).toHaveAttribute(
      'aria-describedby',
      'code-error',
    )
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('submits the converted payload for a new event', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ id: 18 })))
    render(<EventFormDialog onClose={vi.fn()} onSaved={vi.fn()} />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /create event/i }))

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events$/),
      expect.objectContaining({
        method: 'POST',
        body: expect.stringContaining('"price_paise":75000'),
      }),
    )
  })

  it('pre-fills fields when editing', () => {
    const event = {
      id: 18,
      code: 'FEST-1',
      name: 'Spring Festival',
      venue: 'City Hall',
      category: 'concert',
      starts_at: new Date(2030, 0, 2, 15, 4, 0).toISOString(),
      price_paise: 9950,
      seats_available: 35,
    }

    render(<EventFormDialog event={event} onClose={vi.fn()} onSaved={vi.fn()} />)

    expect(screen.getByLabelText(/event code/i)).toHaveValue('FEST-1')
    expect(screen.getByLabelText(/price in rupees/i)).toHaveValue(99.5)
    expect(screen.getByLabelText(/available seats/i)).toHaveValue(35)
  })

  it('shows a server duplicate-code error', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        response({ detail: 'Event code already exists' }, 409),
      ),
    )
    render(<EventFormDialog onClose={vi.fn()} onSaved={vi.fn()} />)

    await fillValidForm(user)
    await user.click(screen.getByRole('button', { name: /create event/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event code already exists',
    )
  })

  it('closes on Escape', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(<EventFormDialog onClose={onClose} onSaved={vi.fn()} />)

    await user.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalled()
  })
})
