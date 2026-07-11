const CATEGORIES_URL = '/mock/habit-categories.json'
const HABITS_KEY = 'disciplineTracker_user_habits'
const ONBOARDING_KEY = 'disciplineTracker_onboarding'

const delay = (ms = 300) => new Promise((resolve) => setTimeout(resolve, ms))

function loadMap(key) {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '{}')
  } catch {
    return {}
  }
}

function saveMap(key, map) {
  localStorage.setItem(key, JSON.stringify(map))
}

export async function getCategories() {
  const response = await fetch(CATEGORIES_URL)
  if (!response.ok) {
    throw new Error('Failed to load habit categories')
  }
  const data = await response.json()
  return data.categories
}

export function getUserHabits(userId) {
  const map = loadMap(HABITS_KEY)
  return map[String(userId)] ?? []
}

export function hasCompletedOnboarding(userId) {
  const map = loadMap(ONBOARDING_KEY)
  return Boolean(map[String(userId)])
}

export async function saveUserHabits(userId, habits) {
  await delay()
  const map = loadMap(HABITS_KEY)
  map[String(userId)] = habits
  saveMap(HABITS_KEY, map)
  return { success: true, data: { habits } }
}

export async function addUserHabit(userId, { label, category, categoryLabel }) {
  await delay()

  const trimmed = label.trim()
  if (!trimmed) {
    return { success: false, error: { message: 'Tracker name is required' } }
  }

  if (!category) {
    return { success: false, error: { message: 'Please select a category' } }
  }

  const map = loadMap(HABITS_KEY)
  const habits = map[String(userId)] ?? []

  const exists = habits.some(
    (habit) =>
      habit.category === category &&
      habit.label.toLowerCase() === trimmed.toLowerCase(),
  )

  if (exists) {
    return {
      success: false,
      error: { message: 'This tracker already exists in that category' },
    }
  }

  const newHabit = {
    id: `habit-${Date.now()}`,
    label: trimmed,
    category,
    categoryLabel,
    custom: true,
  }

  const updated = [...habits, newHabit]
  map[String(userId)] = updated
  saveMap(HABITS_KEY, map)

  return { success: true, data: { habits: updated, habit: newHabit } }
}

export async function removeUserHabit(userId, habitId) {
  await delay()
  const map = loadMap(HABITS_KEY)
  const habits = map[String(userId)] ?? []
  const updated = habits.filter((habit) => habit.id !== habitId)
  map[String(userId)] = updated
  saveMap(HABITS_KEY, map)
  return { success: true, data: { habits: updated } }
}

export async function completeOnboarding(userId) {
  await delay()
  const map = loadMap(ONBOARDING_KEY)
  map[String(userId)] = true
  saveMap(ONBOARDING_KEY, map)
  return { success: true }
}

// Swap for real backend when ready:
// GET  /api/habit-categories
// POST /api/users/:id/habits  { habits: [...] }
