import { apiRequest } from './client'

export function register(details) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: details,
    authenticated: false,
  })
}

export function login(credentials) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: credentials,
    authenticated: false,
  })
}

export function me() {
  return apiRequest('/api/auth/me')
}
