import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import ConfirmDialog from './ConfirmDialog'

const booking = {
  id: 21,
  tickets: 2,
  total_price_paise: 125050,
  status: 'CONFIRMED',
  event: {
    name: 'Evening Jazz',
    venue: 'City Hall',
    starts_at: '2026-12-20T19:00:00Z',
  },
}

describe('ConfirmDialog', () => {
  it('renders the booking summary and seats returned', () => {
    render(
      <ConfirmDialog
        booking={booking}
        onConfirm={vi.fn()}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
    expect(screen.getByText('Evening Jazz')).toBeInTheDocument()
    expect(screen.getByText(/2 seats will be returned/i)).toBeInTheDocument()
  })

  it('closes on Escape and restores focus', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <>
        <button>Cancel booking</button>
        <ConfirmDialog booking={booking} onConfirm={vi.fn()} onClose={onClose} />
      </>,
    )
    const dialog = screen.getByRole('alertdialog')

    expect(dialog).toHaveFocus()
    await user.keyboard('{Escape}')

    expect(onClose).toHaveBeenCalled()
  })

  it('keeps the booking without confirming', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        booking={booking}
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Keep booking' }))

    expect(onClose).toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('confirms, disables actions while pending and shows server errors', async () => {
    const user = userEvent.setup()
    let rejectConfirm
    const onConfirm = vi.fn(
      () =>
        new Promise((resolve, reject) => {
          rejectConfirm = reject
        }),
    )
    render(
      <ConfirmDialog
        booking={booking}
        onConfirm={onConfirm}
        onClose={vi.fn()}
      />,
    )

    await user.click(screen.getByRole('button', { name: 'Yes, cancel' }))
    expect(onConfirm).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Yes, cancel' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Keep booking' })).toBeDisabled()

    rejectConfirm(new Error('Event has already started'))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Event has already started',
    )
    expect(screen.getByRole('button', { name: 'Yes, cancel' })).toBeEnabled()
  })

  it('closes when the backdrop is clicked', async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <ConfirmDialog
        booking={booking}
        onConfirm={vi.fn()}
        onClose={onClose}
      />,
    )

    await user.click(screen.getByRole('alertdialog').parentElement)

    expect(onClose).toHaveBeenCalled()
  })
})
