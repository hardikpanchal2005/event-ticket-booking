const API_BASE_URL = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000')
  .replace(/\/+$/, '')

export const TOKEN_STORAGE_KEY = 'evently_access_token'

let unauthorizedHandler = null

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null
    }
  }
}

function getErrorMessage(payload) {
  if (typeof payload?.detail === 'string') {
    return payload.detail
  }
  if (Array.isArray(payload?.detail)) {
    const messages = payload.detail
      .map((item) => item?.msg)
      .filter((message) => typeof message === 'string' && message.length > 0)
    if (messages.length > 0) {
      return messages.join('; ')
    }
  }
  return 'The request could not be completed'
}

export async function apiRequest(
  path,
  { body, headers = {}, authenticated = true, ...options } = {},
) {
  const token = authenticated
    ? localStorage.getItem(TOKEN_STORAGE_KEY)
    : null
  const requestHeaders = {
    Accept: 'application/json',
    ...headers,
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
  }
  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: requestHeaders,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    })
  } catch {
    throw new ApiError(
      0,
      'Cannot reach the server. Check your connection and try again.',
    )
  }

  if (response.status === 204) {
    return null
  }

  let payload = null
  try {
    payload = await response.json()
  } catch {
    payload = null
  }

  if (!response.ok) {
    if (response.status === 401 && token && unauthorizedHandler) {
      unauthorizedHandler()
    }
    throw new ApiError(response.status, getErrorMessage(payload))
  }

  return payload
}
