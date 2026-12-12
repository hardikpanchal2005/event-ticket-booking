import { apiRequest } from './client'

export function bookEvent(eventId, tickets) {
  return apiRequest(`/api/events/${eventId}/book`, {
    method: 'POST',
    body: { tickets },
  })
}

export function listMyBookings() {
  return apiRequest('/api/bookings/me', { method: 'GET' })
}

export function cancelBooking(bookingId) {
  return apiRequest(`/api/bookings/${bookingId}/cancel`, {
    method: 'POST',
  })
}
