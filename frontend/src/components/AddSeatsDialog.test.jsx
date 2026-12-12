import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import AddSeatsDialog from './AddSeatsDialog'

const event = {
  id: 7,
  name: 'Spring Festival',
  seats_available: 12,
}

function response(data) {
  return {
    ok: true,
    status: 200,
    json: vi.fn().mockResolvedValue(data),
  }
}

describe('AddSeatsDialog', () => {
  it.each(['0', '1.5'])('rejects invalid seat count %s', async (value) => {
    const user = userEvent.setup()
    render(<AddSeatsDialog event={event} onClose={vi.fn()} onAdded={vi.fn()} />)
    const input = screen.getByLabelText(/seats to add/i)

    await user.type(input, value)

    expect(screen.getByRole('alert')).toHaveTextContent(/whole number.*at least 1/i)
    expect(screen.getByRole('button', { name: /add seats/i })).toBeDisabled()
  })

  it('rejects an empty seat count', () => {
    render(<AddSeatsDialog event={event} onClose={vi.fn()} onAdded={vi.fn()} />)

    expect(screen.getByRole('alert')).toHaveTextContent(/whole number.*at least 1/i)
    expect(screen.getByRole('button', { name: /add seats/i })).toBeDisabled()
  })

  it('shows the new total and submits the number of seats', async () => {
    const user = userEvent.setup()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ id: 7 })))
    const onAdded = vi.fn()
    render(<AddSeatsDialog event={event} onClose={vi.fn()} onAdded={onAdded} />)

    await user.type(screen.getByLabelText(/seats to add/i), '5')

    expect(screen.getByText(/17 total seats/i)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /add seats/i }))

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/7\/add-seats$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ seats: 5 }),
      }),
    )
    expect(onAdded).toHaveBeenCalledWith({ id: 7 })
  })
})
