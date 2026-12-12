import { apiRequest } from './client'

export function bookEvent(eventId, tickets) {
  return apiRequest(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  })
}
