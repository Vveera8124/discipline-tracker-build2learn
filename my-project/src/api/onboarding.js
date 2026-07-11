const ONBOARDING_KEY = 'disciplineTracker_onboarding'

function onboardingStorageKey(userId) {
  return `${ONBOARDING_KEY}_${userId}`
}

export function markOnboardingComplete(userId) {
  localStorage.setItem(onboardingStorageKey(userId), 'true')
}

export function clearOnboardingComplete(userId) {
  localStorage.removeItem(onboardingStorageKey(userId))
}

export function isOnboardingMarkedComplete(userId) {
  return localStorage.getItem(onboardingStorageKey(userId)) === 'true'
}
