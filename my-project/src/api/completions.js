const COMPLETIONS_KEY = 'disciplineTracker_completions'

function loadMap() {
  try {
    return JSON.parse(localStorage.getItem(COMPLETIONS_KEY) ?? '{}')
  } catch {
    return {}
  }
}

function saveMap(map) {
  localStorage.setItem(COMPLETIONS_KEY, JSON.stringify(map))
}

function todayKey() {
  return new Date().toISOString().slice(0, 10)
}

function userDayKey(userId, date = todayKey()) {
  return `${userId}_${date}`
}

export function getTodayCompletions(userId) {
  const map = loadMap()
  return map[userDayKey(userId)] ?? []
}

export function isHabitCompletedToday(userId, habitId) {
  return getTodayCompletions(userId).includes(habitId)
}

export function toggleTodayCompletion(userId, habitId) {
  const map = loadMap()
  const key = userDayKey(userId)
  const current = map[key] ?? []

  map[key] = current.includes(habitId)
    ? current.filter((id) => id !== habitId)
    : [...current, habitId]

  saveMap(map)
  return map[key]
}

export function getCompletionStreak(userId) {
  const map = loadMap()
  let streak = 0
  const date = new Date()

  const today = date.toISOString().slice(0, 10)
  if ((map[userDayKey(userId, today)] ?? []).length === 0) {
    date.setDate(date.getDate() - 1)
  }

  while (true) {
    const key = date.toISOString().slice(0, 10)
    const dayCompletions = map[userDayKey(userId, key)] ?? []
    if (dayCompletions.length === 0) break
    streak += 1
    date.setDate(date.getDate() - 1)
  }

  return streak
}

export function getWeeklyActivity(userId) {
  const map = loadMap()
  const days = []

  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date()
    date.setDate(date.getDate() - offset)
    const key = date.toISOString().slice(0, 10)
    const count = (map[userDayKey(userId, key)] ?? []).length
    days.push({
      label: date.toLocaleDateString(undefined, { weekday: 'short' }),
      count,
      isToday: key === todayKey(),
    })
  }

  return days
}
