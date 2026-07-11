import { apiFetch } from './client'
import { getSession } from './auth'
import { fetchDomains, getDomainById, getCategories } from './domains'
import {
  isOnboardingMarkedComplete,
  markOnboardingComplete,
} from './onboarding'

export { getCategories }

function normalizeHabit(habit) {
  const domain = getDomainById(habit.domain_id)
  return {
    id: habit.id,
    label: habit.name,
    name: habit.name,
    domainId: habit.domain_id,
    subcategoryId: habit.subcategory_id,
    category: domain?.key ?? 'other',
    categoryLabel: domain?.name ?? 'Other',
    checkedIn: Boolean(habit.checked_in),
    isActive: habit.is_active === 1,
  }
}

export async function getUserHabits() {
  await fetchDomains()
  const result = await apiFetch('/habits')
  if (!result.success) {
    return result
  }
  return { success: true, data: result.data.map(normalizeHabit) }
}

export async function getTodayHabits() {
  await fetchDomains()
  const result = await apiFetch('/habits/today')
  if (!result.success) {
    return result
  }
  return { success: true, data: result.data.map(normalizeHabit) }
}

export async function hasCompletedOnboarding() {
  const session = getSession()
  const userId = session?.user?.id
  if (!userId) {
    return false
  }

  if (isOnboardingMarkedComplete(userId)) {
    return true
  }

  const result = await getUserHabits()
  if (result.success && result.data.length > 0) {
    markOnboardingComplete(userId)
    return true
  }

  return false
}

export async function createHabit({ name, domainId, subcategoryId = null }) {
  const result = await apiFetch('/habits', {
    method: 'POST',
    body: {
      name: name.trim(),
      domain_id: domainId,
      subcategory_id: subcategoryId,
    },
  })

  if (!result.success) {
    return result
  }

  return { success: true, data: normalizeHabit(result.data) }
}

export async function addUserHabit(_userId, { label, domainId, subcategoryId }) {
  const createResult = await createHabit({
    name: label,
    domainId,
    subcategoryId,
  })

  if (!createResult.success) {
    return createResult
  }

  const habitsResult = await getTodayHabits()
  if (!habitsResult.success) {
    return habitsResult
  }

  const session = getSession()
  if (session?.user?.id && habitsResult.data.length > 0) {
    markOnboardingComplete(session.user.id)
  }

  return { success: true, data: { habits: habitsResult.data } }
}

export async function saveUserHabits(_userId, habits) {
  for (const habit of habits) {
    const result = await createHabit({
      name: habit.label,
      domainId: habit.domainId,
      subcategoryId: habit.subcategoryId ?? null,
    })
    if (!result.success) {
      return result
    }
  }

  const habitsResult = await getUserHabits()
  if (!habitsResult.success) {
    return habitsResult
  }

  const session = getSession()
  if (session?.user?.id && habitsResult.data.length > 0) {
    markOnboardingComplete(session.user.id)
  }

  return { success: true, data: { habits: habitsResult.data } }
}

export async function completeOnboarding() {
  const session = getSession()
  if (session?.user?.id) {
    markOnboardingComplete(session.user.id)
  }
  return { success: true }
}

export async function getActivityCalendar(days = 371) {
  return apiFetch(`/habits/activity?days=${days}`)
}

export async function checkInHabit(habitId) {
  return apiFetch(`/habits/${habitId}/checkins`, {
    method: 'POST',
    body: {},
  })
}

export async function getHabitStreak(habitId) {
  const result = await apiFetch(`/habits/${habitId}/streak`)
  if (!result.success) {
    return 0
  }
  return result.data.streak ?? 0
}

export async function getMaxStreak(habits) {
  if (habits.length === 0) {
    return 0
  }

  const streaks = await Promise.all(habits.map((habit) => getHabitStreak(habit.id)))
  return Math.max(...streaks, 0)
}
