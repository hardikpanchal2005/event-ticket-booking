import { describe, expect, it } from 'vitest'
import { toFormValues, toPayload, validateEventForm } from './eventForm'

function futureLocalDate() {
  const date = new Date(Date.now() + 86400000)
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function validValues(overrides = {}) {
  return {
    code: 'FEST-1',
    name: 'Spring Festival',
    venue: 'City Hall',
    category: 'concert',
    starts_at: futureLocalDate(),
    price: '750',
    seats_available: '100',
    ...overrides,
  }
}

describe('event form helpers', () => {
  it.each([
    ['750', 75000],
    ['99.5', 9950],
  ])('converts rupees %s to %s paise', (price, price_paise) => {
    expect(toPayload(validValues({ price })).price_paise).toBe(price_paise)
  })

  it('round-trips an event date through local input time', () => {
    const starts_at = new Date(2030, 0, 2, 15, 4, 0).toISOString()
    const event = {
      code: 'FEST-1',
      name: 'Spring Festival',
      venue: 'City Hall',
      category: 'concert',
      starts_at,
      price_paise: 75000,
      seats_available: 100,
    }

    expect(toPayload(toFormValues(event)).starts_at).toBe(starts_at)
  })

  it.each([
    [{ code: ' ' }, 'code'],
    [{ price: '-1' }, 'price'],
    [{ price: '2.345' }, 'price'],
    [{ seats_available: '1.5' }, 'seats_available'],
    [{ seats_available: '-1' }, 'seats_available'],
    [{ starts_at: '' }, 'starts_at'],
  ])('rejects invalid event field %s', (overrides, field) => {
    expect(validateEventForm(validValues(overrides))[field]).toBeTruthy()
  })

  it('rejects past dates for new events but permits them for edits', () => {
    const values = validValues({ starts_at: '2020-01-01T10:00' })

    expect(validateEventForm(values).starts_at).toBeTruthy()
    expect(validateEventForm(values, { isNew: false }).starts_at).toBeUndefined()
  })

  it('accepts a valid event form', () => {
    expect(validateEventForm(validValues())).toEqual({})
  })
})
