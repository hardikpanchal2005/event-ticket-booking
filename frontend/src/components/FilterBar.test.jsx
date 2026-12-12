import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import FilterBar from './FilterBar'

describe('FilterBar', () => {
  it('submits the entered, non-empty filters', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<FilterBar onSearch={onSearch} />)

    await user.type(screen.getByLabelText(/event name/i), 'Jazz')
    await user.type(screen.getByLabelText(/venue/i), 'Hall')
    await user.selectOptions(screen.getByLabelText(/category/i), 'concert')
    await user.type(screen.getByLabelText(/date from/i), '2026-12-20')
    await user.type(screen.getByLabelText(/minimum price/i), '750')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(onSearch).toHaveBeenCalledWith({
      name: 'Jazz',
      venue: 'Hall',
      category: 'concert',
      date_from: '2026-12-20',
      min_price: '750',
    })
  })

  it('rejects invalid price ranges without submitting', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<FilterBar onSearch={onSearch} />)

    await user.type(screen.getByLabelText(/minimum price/i), '900')
    await user.type(screen.getByLabelText(/maximum price/i), '800')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/minimum price/i)
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('rejects invalid date ranges without submitting', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<FilterBar onSearch={onSearch} />)

    await user.type(screen.getByLabelText(/date from/i), '2026-12-22')
    await user.type(screen.getByLabelText(/date to/i), '2026-12-20')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/date from/i)
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('clears the inputs and resets the search', async () => {
    const user = userEvent.setup()
    const onSearch = vi.fn()
    render(<FilterBar onSearch={onSearch} />)

    const nameInput = screen.getByLabelText(/event name/i)
    await user.type(nameInput, 'Jazz')
    await user.click(screen.getByRole('button', { name: 'Clear' }))

    expect(nameInput).toHaveValue('')
    expect(onSearch).toHaveBeenLastCalledWith({})
  })
})
