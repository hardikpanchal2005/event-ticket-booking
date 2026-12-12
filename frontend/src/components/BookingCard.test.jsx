import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import BookingCard from './BookingCard'

function makeBooking(overrides = {}) {
  return {
    id: 21,
    tickets: 2,
    total_price_paise: 125050,
    booked_at: '2026-12-10T12:30:00Z',
    status: 'CONFIRMED',
    can_cancel: true,
    event: {
      id: 8,
      code: 'JAZZ-8',
      name: 'Evening Jazz',
      venue: 'City Hall',
      starts_at: '2026-12-20T19:00:00Z',
    },
    ...overrides,
  }
}

describe('BookingCard', () => {
  it('shows event, ticket, price, booking time and confirmed status', () => {
    render(<BookingCard booking={makeBooking()} onCancel={vi.fn()} />)

    expect(screen.getByText('Evening Jazz')).toBeInTheDocument()
    expect(screen.getByText('City Hall')).toBeInTheDocument()
    expect(screen.getByText('2 tickets')).toBeInTheDocument()
    expect(screen.getByText('₹1,250.50')).toBeInTheDocument()
    expect(screen.getByText('Confirmed')).toBeInTheDocument()
    expect(screen.getByText(/Booked on/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /cancel booking/i })).toBeInTheDocument()
  })

  it('shows the cancel action only for cancellable bookings', () => {
    const { rerender } = render(
      <BookingCard booking={makeBooking({ can_cancel: false })} onCancel={vi.fn()} />,
    )

    expect(
      screen.queryByRole('button', { name: /cancel booking/i }),
    ).not.toBeInTheDocument()

    rerender(
      <BookingCard
        booking={makeBooking({ status: 'CANCELLED', can_cancel: true })}
        onCancel={vi.fn()}
      />,
    )
    expect(screen.getByText('Cancelled')).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /cancel booking/i }),
    ).not.toBeInTheDocument()
  })

  it('labels started confirmed events as past', () => {
    render(
      <BookingCard
        booking={makeBooking({
          event: {
            ...makeBooking().event,
            starts_at: '2020-01-01T10:00:00Z',
          },
          can_cancel: false,
        })}
        onCancel={vi.fn()}
      />,
    )

    expect(screen.getByText('Past event')).toBeInTheDocument()
  })

  it('calls onCancel with the booking', async () => {
    const user = userEvent.setup()
    const booking = makeBooking()
    const onCancel = vi.fn()
    render(<BookingCard booking={booking} onCancel={onCancel} />)

    await user.click(screen.getByRole('button', { name: /cancel booking/i }))

    expect(onCancel).toHaveBeenCalledWith(booking)
  })
})
