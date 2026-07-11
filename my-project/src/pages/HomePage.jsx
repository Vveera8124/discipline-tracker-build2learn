import { useMemo, useState } from 'react'
import { getSession } from '../api/auth'
import {
  getCompletionStreak,
  getTodayCompletions,
  getWeeklyActivity,
  toggleTodayCompletion,
} from '../api/completions'
import { useHabits } from '../hooks/useHabits'
import DashboardLayout from '../layouts/DashboardLayout'
import './HomePage.css'

const CATEGORY_META = {
  physical: { label: 'Physical', short: 'Body' },
  mental: { label: 'Mental', short: 'Mind' },
  spiritual: { label: 'Spiritual', short: 'Spirit' },
}

function getGreeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

function formatToday() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

function DashboardContent() {
  const session = getSession()
  const userId = session?.user?.id
  const firstName = session?.user?.name?.split(' ')[0] ?? 'there'

  const { habits, openAddHabit } = useHabits()
  const [completedIds, setCompletedIds] = useState(() =>
    getTodayCompletions(userId),
  )

  const completedCount = completedIds.length
  const totalCount = habits.length
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  const streak = getCompletionStreak(userId)
  const weeklyActivity = getWeeklyActivity(userId)
  const maxWeekly = Math.max(...weeklyActivity.map((day) => day.count), 1)

  const grouped = useMemo(() => {
    return habits.reduce((groups, habit) => {
      const key = habit.category ?? 'other'
      if (!groups[key]) {
        groups[key] = []
      }
      groups[key].push(habit)
      return groups
    }, {})
  }, [habits])

  function handleToggle(habitId) {
    const updated = toggleTodayCompletion(userId, habitId)
    setCompletedIds(updated)
  }

  return (
    <div className="dashboard">
        <header className="dashboard-hero">
          <div>
            <p className="dashboard-date">{formatToday()}</p>
            <h1 className="dashboard-greeting">
              {getGreeting()}, {firstName}
            </h1>
            <p className="dashboard-subtitle">
              {completedCount === totalCount && totalCount > 0
                ? 'All habits done for today. Well done.'
                : `${totalCount - completedCount} habit${totalCount - completedCount === 1 ? '' : 's'} left for today.`}
            </p>
          </div>

          <div className="dashboard-progress-ring" aria-label={`${progress}% complete today`}>
            <svg viewBox="0 0 80 80" role="img" aria-hidden="true">
              <circle className="dashboard-progress-bg" cx="40" cy="40" r="34" />
              <circle
                className="dashboard-progress-fill"
                cx="40"
                cy="40"
                r="34"
                strokeDasharray={`${(progress / 100) * 213.6} 213.6`}
              />
            </svg>
            <span className="dashboard-progress-label">{progress}%</span>
          </div>
        </header>

        <blockquote className="dashboard-quote">
          <p>
            You must never give in to despair. Allow yourself to slip down that road,
            and you surrender to your lowest instincts. In the darkest times, hope is
            something you give yourself. That is the meaning of inner strength.
          </p>
        </blockquote>

        <div className="dashboard-stats">
          <article className="dashboard-stat">
            <p className="dashboard-stat-value">{totalCount}</p>
            <p className="dashboard-stat-label">Total habits</p>
          </article>
          <article className="dashboard-stat">
            <p className="dashboard-stat-value">{completedCount}</p>
            <p className="dashboard-stat-label">Done today</p>
          </article>
          <article className="dashboard-stat">
            <p className="dashboard-stat-value">{streak}</p>
            <p className="dashboard-stat-label">Day streak</p>
          </article>
        </div>

        <section className="dashboard-section">
          <div className="dashboard-section-header">
            <h2>Today&apos;s habits</h2>
            <div className="dashboard-section-actions">
              <span className="dashboard-badge">
                {completedCount}/{totalCount}
              </span>
              <button
                type="button"
                className="dashboard-add-btn"
                onClick={openAddHabit}
              >
                + Add tracker
              </button>
            </div>
          </div>

          {habits.length === 0 ? (
            <div className="dashboard-empty-state">
              <p className="dashboard-empty">
                No trackers yet. Add your first habit to start building discipline.
              </p>
              <button
                type="button"
                className="dashboard-add-btn dashboard-add-btn-lg"
                onClick={openAddHabit}
              >
                + Add your first tracker
              </button>
            </div>
          ) : (
            <ul className="dashboard-habit-list">
              {habits.map((habit) => {
                const done = completedIds.includes(habit.id)
                const meta = CATEGORY_META[habit.category]
                return (
                  <li key={habit.id}>
                    <button
                      type="button"
                      className={`dashboard-habit${done ? ' done' : ''}`}
                      onClick={() => handleToggle(habit.id)}
                      aria-pressed={done}
                    >
                      <span className="dashboard-habit-check" aria-hidden="true">
                        {done ? '✓' : ''}
                      </span>
                      <span className="dashboard-habit-info">
                        <span className="dashboard-habit-name">{habit.label}</span>
                        <span className="dashboard-habit-category">
                          {meta?.label ?? habit.categoryLabel}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <div className="dashboard-grid">
          <section className="dashboard-section dashboard-weekly">
            <h2>This week</h2>
            <div className="dashboard-chart">
              {weeklyActivity.map((day) => (
                <div key={day.label} className="dashboard-chart-col">
                  <div
                    className={`dashboard-chart-bar${day.isToday ? ' today' : ''}`}
                    style={{ height: `${(day.count / maxWeekly) * 100}%` }}
                    title={`${day.count} completed`}
                  />
                  <span className="dashboard-chart-label">{day.label}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="dashboard-section dashboard-categories">
            <h2>By category</h2>
            {Object.keys(grouped).length === 0 ? (
              <p className="dashboard-empty">Categories will appear here.</p>
            ) : (
              <ul className="dashboard-category-list">
                {Object.entries(grouped).map(([categoryId, items]) => {
                  const meta = CATEGORY_META[categoryId]
                  const doneInCategory = items.filter((habit) =>
                    completedIds.includes(habit.id),
                  ).length
                  const categoryProgress =
                    items.length > 0
                      ? Math.round((doneInCategory / items.length) * 100)
                      : 0

                  return (
                    <li key={categoryId} className="dashboard-category-card">
                      <div className="dashboard-category-top">
                        <span className={`dashboard-category-icon cat-${categoryId}`}>
                          {meta?.short?.[0] ?? categoryId[0]?.toUpperCase()}
                        </span>
                        <div>
                          <p className="dashboard-category-name">
                            {meta?.label ?? categoryId}
                          </p>
                          <p className="dashboard-category-count">
                            {doneInCategory}/{items.length} done
                          </p>
                        </div>
                        <span className="dashboard-category-pct">{categoryProgress}%</span>
                      </div>
                      <div className="dashboard-category-bar">
                        <span style={{ width: `${categoryProgress}%` }} />
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
  )
}

function HomePage() {
  return (
    <DashboardLayout>
      <DashboardContent />
    </DashboardLayout>
  )
}

export default HomePage
