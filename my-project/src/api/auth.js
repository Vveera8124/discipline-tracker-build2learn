import { apiFetch } from './client'
import { clearOnboardingComplete } from './onboarding'

const SESSION_KEY = 'disciplineTracker_session'

function saveSession(user, token) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ user, token }))
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

export function clearSession() {
  const session = getSession()
  if (session?.user?.id) {
    clearOnboardingComplete(session.user.id)
  }
  localStorage.removeItem(SESSION_KEY)
}

export async function login(email, password) {
  const result = await apiFetch('/auth/login', {
    method: 'POST',
    body: { email: email.trim(), password },
  })

  if (!result.success) {
    return result
  }

  saveSession(result.data.user, result.data.token)
  return { success: true, data: result.data }
}

export async function signup(name, email, password) {
  const result = await apiFetch('/auth/register', {
    method: 'POST',
    body: {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    },
  })

  if (!result.success) {
    return result
  }

  saveSession(result.data.user, result.data.token)
  return { success: true, data: result.data }
}

export async function logout() {
  const result = await apiFetch('/auth/logout', { method: 'POST' })
  clearSession()
  return result
}
