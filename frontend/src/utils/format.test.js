import { describe, expect, it } from 'vitest'
import { formatDateTime, formatPrice, hasStarted } from './format'

describe('formatPrice', () => {
  it('formats paise as rupees with Indian grouping and decimals as needed', () => {
    expect(formatPrice(50000)).toBe('₹500')
    expect(formatPrice(125050)).toBe('₹1,250.50')
    expect(formatPrice(0)).toBe('₹0')
  })
})

describe('date formatting helpers', () => {
  it('formats a date and time in the local timezone', () => {
    const date = new Date('2030-06-15T18:30:00.000Z')
    const expected = new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date)

    expect(formatDateTime(date)).toBe(expected)
  })

  it('reports whether a date has started', () => {
    expect(hasStarted('2000-01-01T00:00:00.000Z')).toBe(true)
    expect(
      hasStarted(new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()),
    ).toBe(false)
  })
})
