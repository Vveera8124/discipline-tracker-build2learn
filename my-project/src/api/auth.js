const MOCK_USERS_URL = '/mock/users.json'
const MOCK_USERS_KEY = 'disciplineTracker_mock_users'
const SESSION_KEY = 'disciplineTracker_session'

const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms))

function loadStoredUsers() {
  try {
    return JSON.parse(localStorage.getItem(MOCK_USERS_KEY) ?? '[]')
  } catch {
    return []
  }
}

function saveStoredUsers(users) {
  localStorage.setItem(MOCK_USERS_KEY, JSON.stringify(users))
}

async function getAllUsers() {
  const response = await fetch(MOCK_USERS_URL)
  if (!response.ok) {
    throw new Error('Failed to load mock users')
  }

  const data = await response.json()
  return [...data.users, ...loadStoredUsers()]
}

function toPublicUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  }
}

function createMockToken(user) {
  return `mock-token-${user.id}-${Date.now()}`
}

function saveSession(user, token) {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ user: toPublicUser(user), token }),
  )
}

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY))
  } catch {
    return null
  }
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY)
}

export async function login(email, password) {
  await delay()

  const users = await getAllUsers()
  const user = users.find(
    (entry) =>
      entry.email.toLowerCase() === email.trim().toLowerCase() &&
      entry.password === password,
  )

  if (!user) {
    return {
      success: false,
      error: { message: 'Invalid email or password' },
    }
  }

  const token = createMockToken(user)
  saveSession(user, token)

  return {
    success: true,
    data: { user: toPublicUser(user), token },
  }
}

export async function signup(name, email, password) {
  await delay()

  const users = await getAllUsers()
  const normalizedEmail = email.trim().toLowerCase()

  if (users.some((entry) => entry.email.toLowerCase() === normalizedEmail)) {
    return {
      success: false,
      error: { message: 'An account with this email already exists' },
    }
  }

  const newUser = {
    id: Date.now(),
    name: name.trim(),
    email: normalizedEmail,
    password,
  }

  const storedUsers = loadStoredUsers()
  storedUsers.push(newUser)
  saveStoredUsers(storedUsers)

  const token = createMockToken(newUser)
  saveSession(newUser, token)

  return {
    success: true,
    data: { user: toPublicUser(newUser), token },
  }
}

// Swap these fetch calls for real backend endpoints when ready:
// POST /api/auth/login  { email, password }
// POST /api/auth/signup { name, email, password }
