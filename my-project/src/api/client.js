import { clearSession, getSession } from './auth'

const API_BASE = import.meta.env.VITE_API_URL ?? '/api'

export async function apiFetch(path, options = {}) {
  const session = getSession()
  const headers = {
    'Content-Type': 'application/json',
    ...options.headers,
  }

  if (session?.token) {
    headers.Authorization = `Bearer ${session.token}`
  }

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  })

  if (response.status === 204) {
    return { success: true, data: null }
  }

  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    if (response.status === 401) {
      clearSession()
    }
    return {
      success: false,
      error: { message: payload?.error ?? 'Request failed' },
    }
  }

  return { success: true, data: payload }
}
