import { apiRequest } from './client'

export function listEvents() {
  return apiRequest('/api/events', { method: 'GET' })
}

export function searchEvents(filters) {
  const params = new URLSearchParams()

  Object.entries(filters).forEach(([key, value]) => {
    if (value === null || value === undefined) {
      return
    }

    const rawValue = String(value).trim()
    if (!rawValue) {
      return
    }
    const parameter =
      key === 'min_price' || key === 'max_price'
        ? String(Math.round(Number(rawValue) * 100))
        : rawValue
    if (parameter) {
      params.set(key, parameter)
    }
  })

  const query = params.toString()
  return apiRequest(`/api/events/search${query ? `?${query}` : ''}`, {
    method: 'GET',
  })
}
