import { useEffect, useMemo, useState } from 'react'
import { getSession } from '../api/auth'
import { getWeeklyBalance } from '../api/balance'
import { checkInHabit, getActivityCalendar, getMaxStreak } from '../api/habits'
import ActivityCalendar from '../components/ActivityCalendar'
import { useHabits } from '../hooks/useHabits'
import DashboardLayout from '../layouts/DashboardLayout'
import './HomePage.css'

const CATEGORY_META = {
  body: { label: 'Body', short: 'Body' },
  mind: { label: 'Mind', short: 'Mind' },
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
  const firstName = session?.user?.name?.split(' ')[0] ?? 'there'

  const { habits, loading, refreshHabits, openAddHabit } = useHabits()
  const [streak, setStreak] = useState(0)
  const [weeklyBalance, setWeeklyBalance] = useState(null)
  const [activityData, setActivityData] = useState(null)
  const [activityLoading, setActivityLoading] = useState(true)
  const [togglingId, setTogglingId] = useState(null)

  const completedCount = habits.filter((habit) => habit.checkedIn).length
  const totalCount = habits.length
  const progress = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0

  useEffect(() => {
    let cancelled = false

    getMaxStreak(habits).then((value) => {
      if (!cancelled) {
        setStreak(value)
      }
    })

    return () => {
      cancelled = true
    }
  }, [habits])

  useEffect(() => {
    getWeeklyBalance().then((result) => {
      if (result.success) {
        setWeeklyBalance(result.data)
      }
    })
  }, [habits])

  useEffect(() => {
    let cancelled = false

    getActivityCalendar().then((result) => {
      if (cancelled) return
      if (result.success) {
        setActivityData(result.data)
      }
      setActivityLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [habits])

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

  async function handleToggle(habit) {
    if (habit.checkedIn || togglingId === habit.id) {
      return
    }

    setTogglingId(habit.id)
    const result = await checkInHabit(habit.id)
    if (result.success) {
      await refreshHabits()
    }
    setTogglingId(null)
  }

  if (loading) {
    return <p className="dashboard-loading">Loading your dashboard…</p>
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
          <p className="dashboard-stat-label">Best streak</p>
        </article>
      </div>

      <section className="dashboard-section dashboard-activity">
        <div className="dashboard-section-header">
          <h2>Activity</h2>
          {activityData && (
            <span className="dashboard-badge">
              {activityData.active_habits} active habit
              {activityData.active_habits === 1 ? '' : 's'}
            </span>
          )}
        </div>
        <ActivityCalendar activityData={activityData} loading={activityLoading} />
      </section>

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
              const done = habit.checkedIn
              const meta = CATEGORY_META[habit.category]
              return (
                <li key={habit.id}>
                  <button
                    type="button"
                    className={`dashboard-habit${done ? ' done' : ''}`}
                    onClick={() => handleToggle(habit)}
                    aria-pressed={done}
                    disabled={togglingId === habit.id}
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
          <h2>Weekly balance</h2>
          {weeklyBalance ? (
            <>
              <p className="dashboard-balance-overall">
                {weeklyBalance.overall_balance_pct}% overall
              </p>
              <ul className="dashboard-balance-list">
                {weeklyBalance.domains
                  .filter((domain) => domain.active_habits > 0)
                  .map((domain) => (
                    <li key={domain.domain_id} className="dashboard-balance-item">
                      <div className="dashboard-balance-top">
                        <span>{domain.name}</span>
                        <span>{domain.balance_pct ?? 0}%</span>
                      </div>
                      <div className="dashboard-category-bar">
                        <span style={{ width: `${domain.balance_pct ?? 0}%` }} />
                      </div>
                    </li>
                  ))}
              </ul>
            </>
          ) : (
            <p className="dashboard-empty">Balance data will appear here.</p>
          )}
        </section>

        <section className="dashboard-section dashboard-categories">
          <h2>By category</h2>
          {Object.keys(grouped).length === 0 ? (
            <p className="dashboard-empty">Categories will appear here.</p>
          ) : (
            <ul className="dashboard-category-list">
              {Object.entries(grouped).map(([categoryId, items]) => {
                const meta = CATEGORY_META[categoryId]
                const doneInCategory = items.filter((habit) => habit.checkedIn).length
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
