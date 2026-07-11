import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getSession } from '../api/auth'
import {
  completeOnboarding,
  getCategories,
  saveUserHabits,
} from '../api/habits'
import './OnboardingPage.css'

function OnboardingPage() {
  const navigate = useNavigate()
  const session = getSession()

  const [categories, setCategories] = useState([])
  const [step, setStep] = useState(0)
  const [selected, setSelected] = useState({})
  const [customInput, setCustomInput] = useState('')
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    getCategories()
      .then((result) => {
        if (!result.success) {
          setError(result.error.message)
          return
        }
        setCategories(result.data)
      })
      .catch(() => setError('Could not load habit categories.'))
      .finally(() => setLoading(false))
  }, [])

  const currentCategory = categories[step]
  const isLastStep = step === categories.length - 1
  const currentSelections = selected[currentCategory?.id] ?? []

  function toggleHabit(habit) {
    if (!currentCategory) return

    setSelected((prev) => {
      const categoryHabits = prev[currentCategory.id] ?? []
      const exists = categoryHabits.some((entry) => entry.id === habit.id)

      return {
        ...prev,
        [currentCategory.id]: exists
          ? categoryHabits.filter((entry) => entry.id !== habit.id)
          : [...categoryHabits, habit],
      }
    })
  }

  function addCustomHabit() {
    const label = customInput.trim()
    if (!label || !currentCategory) return

    const customHabit = {
      id: `custom-${currentCategory.id}-${Date.now()}`,
      label,
      custom: true,
    }

    setSelected((prev) => ({
      ...prev,
      [currentCategory.id]: [...(prev[currentCategory.id] ?? []), customHabit],
    }))
    setCustomInput('')
  }

  function handleCustomKeyDown(event) {
    if (event.key === 'Enter') {
      event.preventDefault()
      addCustomHabit()
    }
  }

  async function handleFinish() {
    setError('')
    setSubmitting(true)

    try {
      const habits = categories.flatMap((category) =>
        (selected[category.id] ?? []).map((habit) => ({
          label: habit.label,
          domainId: category.domainId,
          subcategoryId: habit.subcategoryId ?? null,
        })),
      )

      const result = await saveUserHabits(null, habits)
      if (!result.success) {
        setError(result.error.message)
        return
      }

      await completeOnboarding()
      navigate('/', { replace: true })
    } catch {
      setError('Could not save your habits. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  function handleNext() {
    if (isLastStep) {
      if (totalSelected === 0) {
        setError('Pick at least one habit to continue.')
        return
      }
      handleFinish()
      return
    }
    setStep((value) => value + 1)
    setCustomInput('')
  }

  function handleBack() {
    setStep((value) => value - 1)
    setCustomInput('')
  }

  const totalSelected = Object.values(selected).flat().length

  if (loading) {
    return (
      <div className="onboarding-page">
        <p className="onboarding-loading">Loading…</p>
      </div>
    )
  }

  if (!currentCategory) {
    return (
      <div className="onboarding-page">
        <p className="onboarding-error">No categories found.</p>
      </div>
    )
  }

  return (
    <div className="onboarding-page">
      <div className="onboarding-card">
        <header className="onboarding-header">
          <p className="onboarding-greeting">
            Welcome, {session?.user?.name?.split(' ')[0] ?? 'there'}
          </p>
          <h1>What do you want to track?</h1>
          <p className="onboarding-subtitle">
            Pick the habits you already do or want to build. You can always
            change these later.
          </p>
        </header>

        <div className="onboarding-progress" aria-label="Onboarding progress">
          {categories.map((category, index) => (
            <div
              key={category.id}
              className={`onboarding-progress-step${
                index === step ? ' active' : index < step ? ' done' : ''
              }`}
            >
              <span>{index + 1}</span>
              <p>{category.label}</p>
            </div>
          ))}
        </div>

        <section className="onboarding-step">
          <div className="onboarding-step-header">
            <h2>{currentCategory.label}</h2>
            <p>{currentCategory.description}</p>
          </div>

          <div className="onboarding-habits">
            {currentCategory.habits.map((habit) => {
              const isSelected = currentSelections.some(
                (entry) => entry.id === habit.id,
              )
              return (
                <button
                  key={habit.id}
                  type="button"
                  className={`onboarding-habit${isSelected ? ' selected' : ''}`}
                  onClick={() => toggleHabit(habit)}
                  aria-pressed={isSelected}
                >
                  {habit.label}
                </button>
              )
            })}
          </div>

          <div className="onboarding-custom">
            <label htmlFor="custom-habit">Add your own</label>
            <div className="onboarding-custom-row">
              <input
                id="custom-habit"
                type="text"
                value={customInput}
                onChange={(event) => setCustomInput(event.target.value)}
                onKeyDown={handleCustomKeyDown}
                placeholder={`e.g. ${currentCategory.id === 'body' ? 'Morning run' : currentCategory.id === 'mind' ? 'Language practice' : 'Evening prayer'}`}
              />
              <button
                type="button"
                className="onboarding-add"
                onClick={addCustomHabit}
                disabled={!customInput.trim()}
              >
                Add
              </button>
            </div>
          </div>

          {currentSelections.some((entry) => entry.custom) && (
            <ul className="onboarding-custom-list">
              {currentSelections
                .filter((entry) => entry.custom)
                .map((habit) => (
                  <li key={habit.id}>
                    {habit.label}
                    <button
                      type="button"
                      onClick={() => toggleHabit(habit)}
                      aria-label={`Remove ${habit.label}`}
                    >
                      ×
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </section>

        {error && <p className="onboarding-error">{error}</p>}

        <footer className="onboarding-footer">
          <p className="onboarding-count">
            {totalSelected} habit{totalSelected === 1 ? '' : 's'} selected
          </p>
          <div className="onboarding-actions">
            {step > 0 && (
              <button
                type="button"
                className="onboarding-back"
                onClick={handleBack}
                disabled={submitting}
              >
                Back
              </button>
            )}
            <button
              type="button"
              className="onboarding-next"
              onClick={handleNext}
              disabled={submitting}
            >
              {submitting
                ? 'Saving…'
                : isLastStep
                  ? 'Finish setup'
                  : 'Continue'}
            </button>
          </div>
        </footer>
      </div>
    </div>
  )
}

export default OnboardingPage
