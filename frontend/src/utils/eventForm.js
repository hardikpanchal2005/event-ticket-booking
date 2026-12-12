function pad(value) {
  return String(value).padStart(2, '0')
}

function toLocalDateTime(value) {
  if (!value) {
    return ''
  }
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

export function toFormValues(event) {
  return {
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? '',
    starts_at: toLocalDateTime(event?.starts_at),
    price:
      event?.price_paise === undefined
        ? ''
        : String(event.price_paise / 100),
    seats_available:
      event?.seats_available === undefined
        ? ''
        : String(event.seats_available),
  }
}

export function toPayload(values) {
  return {
    code: values.code.trim(),
    name: values.name.trim(),
    venue: values.venue.trim(),
    category: values.category.trim(),
    starts_at: new Date(values.starts_at).toISOString(),
    price_paise: Math.round(Number(values.price) * 100),
    seats_available: Number(values.seats_available),
  }
}

export function validateEventForm(values, { isNew = true } = {}) {
  const errors = {}
  const requiredFields = [
    ['code', 'Event code'],
    ['name', 'Event name'],
    ['venue', 'Venue'],
    ['category', 'Category'],
  ]

  requiredFields.forEach(([field, label]) => {
    if (!values[field]?.trim()) {
      errors[field] = `${label} is required`
    }
  })

  const price = values.price?.trim() ?? ''
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(price)) {
    errors.price = 'Enter a price of 0 or more with at most 2 decimals'
  }

  const seats = values.seats_available?.trim() ?? ''
  if (!/^\d+$/.test(seats)) {
    errors.seats_available = 'Seats must be a whole number of 0 or more'
  }

  const startsAt = values.starts_at?.trim() ?? ''
  const eventTime = new Date(startsAt).getTime()
  if (!startsAt || Number.isNaN(eventTime)) {
    errors.starts_at = 'Date and time are required'
  } else if (isNew && eventTime <= Date.now()) {
    errors.starts_at = 'New events must be scheduled in the future'
  }

  return errors
}
