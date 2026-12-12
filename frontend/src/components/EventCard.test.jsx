import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import EventCard from './EventCard'
import { formatDateTime } from '../utils/format'

function makeEvent(overrides = {}) {
  return {
    id: 8,
    code: 'JAZZ-8',
    name: 'Evening Jazz',
    venue: 'City Hall',
    category: 'concert',
    starts_at: new Date(Date.now() + 86400000).toISOString(),
    price_paise: 50000,
    seats_available: 30,
    ...overrides,
  }
}

describe('EventCard', () => {
  it('shows event details, price and formatted date', () => {
    const event = makeEvent()

    render(<EventCard event={event} onBook={vi.fn()} />)

    expect(screen.getByText(event.name)).toBeInTheDocument()
    expect(screen.getByText(event.venue)).toBeInTheDocument()
    expect(screen.getByText('₹500')).toBeInTheDocument()
    expect(screen.getByText(formatDateTime(event.starts_at))).toBeInTheDocument()
  })

  it('disables booking for sold-out and started events', () => {
    const { rerender } = render(
      <EventCard event={makeEvent({ seats_available: 0 })} onBook={vi.fn()} />,
    )

    expect(screen.getByText('Sold out')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Sold out' })).toBeDisabled()

    rerender(
      <EventCard
        event={makeEvent({
          starts_at: new Date(Date.now() - 86400000).toISOString(),
        })}
        onBook={vi.fn()}
      />,
    )

    expect(screen.getByText('Started')).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Already started' }),
    ).toBeDisabled()
  })

  it('shows low seat count and invokes onBook for available events', async () => {
    const user = userEvent.setup()
    const onBook = vi.fn()
    const event = makeEvent({ seats_available: 3 })

    render(<EventCard event={event} onBook={onBook} />)

    expect(screen.getByText('Only 3 left')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Book tickets' }))
    expect(onBook).toHaveBeenCalledWith(event)
  })
})
