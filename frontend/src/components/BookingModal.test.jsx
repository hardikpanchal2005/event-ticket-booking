import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import BookingModal from './BookingModal'

function makeEvent(overrides = {}) {
  return {
    id: 12,
    name: 'Evening Jazz',
    venue: 'City Hall',
    starts_at: new Date(Date.now() + 86400000).toISOString(),
    price_paise: 50000,
    seats_available: 3,
    ...overrides,
  }
}

function response(data, status = 201) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(data),
  }
}

function ModalLauncher({ event = makeEvent(), onBooked = vi.fn() }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>Open booking</button>
      {open && (
        <BookingModal
          event={event}
          onClose={() => setOpen(false)}
          onBooked={onBooked}
        />
      )}
    </>
  )
}

describe('BookingModal', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    localStorage.clear()
  })

  it('starts at one, caps the stepper, and never decrements below one', async () => {
    const user = userEvent.setup()
    render(<BookingModal event={makeEvent()} onClose={vi.fn()} />)
    const input = screen.getByRole('spinbutton', { name: /number of tickets/i })

    expect(input).toHaveValue(1)
    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    expect(input).toHaveValue(3)

    await user.click(screen.getByRole('button', { name: /decrease tickets/i }))
    await user.click(screen.getByRole('button', { name: /decrease tickets/i }))
    await user.click(screen.getByRole('button', { name: /decrease tickets/i }))
    expect(input).toHaveValue(1)
  })

  it.each(['0', '1.5', '4'])(
    'rejects ticket quantity %s',
    async (quantity) => {
      const user = userEvent.setup()
      render(<BookingModal event={makeEvent()} onClose={vi.fn()} />)

      await user.clear(
        screen.getByRole('spinbutton', { name: /number of tickets/i }),
      )
      await user.type(
        screen.getByRole('spinbutton', { name: /number of tickets/i }),
        quantity,
      )

      expect(screen.getByRole('alert')).toHaveTextContent(/between 1 and 3/i)
      expect(
        screen.getByRole('button', { name: /confirm booking/i }),
      ).toBeDisabled()
    },
  )

  it('updates total and confirms the selected quantity', async () => {
    const user = userEvent.setup()
    const onBooked = vi.fn()
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ id: 41 })))
    render(<BookingModal event={makeEvent()} onClose={vi.fn()} onBooked={onBooked} />)

    await user.click(screen.getByRole('button', { name: /increase tickets/i }))
    expect(screen.getByText('₹1,000')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /confirm booking/i }))

    expect(fetch).toHaveBeenCalledWith(
      expect.stringMatching(/\/api\/events\/12\/book$/),
      expect.objectContaining({
        method: 'POST',
        body: JSON.stringify({ tickets: 2 }),
      }),
    )
    expect(onBooked).toHaveBeenCalledWith(2)
  })

  it('shows server errors and closes on Escape, restoring focus', async () => {
    const user = userEvent.setup()
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(response({ detail: 'Not enough seats' }, 400)),
    )
    render(<ModalLauncher />)
    const opener = screen.getByRole('button', { name: 'Open booking' })

    await user.click(opener)
    expect(screen.getByRole('dialog')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: /confirm booking/i }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Not enough seats')

    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('closes on backdrop click and restores focus', async () => {
    const user = userEvent.setup()
    render(<ModalLauncher />)
    const opener = screen.getByRole('button', { name: 'Open booking' })

    await user.click(opener)
    await user.click(screen.getByRole('dialog').parentElement)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })
})
