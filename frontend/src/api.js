const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api'
const AUTH_EVENT = 'nexus:session-expired'
const PUBLIC_AUTH_PATHS = ['/auth/login', '/auth/me', '/auth/logout']

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export async function apiFetch(path, options = {}) {
  const headers = new Headers(options.headers || {})
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers,
      credentials: 'include',
    })
  } catch {
    throw new ApiError('Unable to reach the Nexus ITSM server. Check your connection and try again.', 0)
  }

  if (
    response.status === 401 &&
    !PUBLIC_AUTH_PATHS.includes(path) &&
    typeof window !== 'undefined'
  ) {
    window.dispatchEvent(new CustomEvent(AUTH_EVENT))
  }

  return response
}

async function requestJson(path, options) {
  const response = await apiFetch(path, options)
  const data = response.status === 204 ? null : await response.json().catch(() => null)

  if (!response.ok) {
    throw new ApiError(data?.error || 'The request could not be completed.', response.status)
  }

  return data
}

export async function login(email, password) {
  const data = await requestJson('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  return data.user
}

export async function getCurrentUser() {
  const data = await requestJson('/auth/me')
  return data.user
}

export function logout() {
  return requestJson('/auth/logout', { method: 'POST' })
}

export function getTickets() {
  return requestJson('/tickets')
}

export function createTicket(ticketData) {
  return requestJson('/tickets', {
    method: 'POST',
    body: JSON.stringify(ticketData),
  })
}

export function updateTicket(id, ticketData) {
  return requestJson(`/tickets/${id}`, {
    method: 'PUT',
    body: JSON.stringify(ticketData),
  })
}

export function deleteTicket(id) {
  return requestJson(`/tickets/${id}`, { method: 'DELETE' })
}

export function getTicketComments(ticketId) {
  return requestJson(`/tickets/${ticketId}/comments`)
}

export function createTicketComment(ticketId, commentData) {
  return requestJson(`/tickets/${ticketId}/comments`, {
    method: 'POST',
    body: JSON.stringify(commentData),
  })
}

export function getUsers() {
  return requestJson('/users')
}

export function createUser(userData) {
  return requestJson('/users', {
    method: 'POST',
    body: JSON.stringify(userData),
  })
}

export function updateUser(id, userData) {
  return requestJson(`/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(userData),
  })
}

export function updateUserStatus(id, status) {
  return requestJson(`/users/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
}
