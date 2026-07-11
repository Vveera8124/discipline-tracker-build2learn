import { useMemo } from 'react'
import './ActivityCalendar.css'

function parseDate(dateStr) {
  return new Date(`${dateStr}T00:00:00`)
}

function formatTooltip(day) {
  if (!day) return ''
  const label = parseDate(day.date).toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
  if (day.total === 0) {
    return `${label}: no active habits`
  }
  if (day.percentage === 0) {
    return `${label}: 0/${day.total} habits (0%)`
  }
  return `${label}: ${day.completed}/${day.total} habits (${day.percentage}%)`
}

function getCellStyle(percentage) {
  if (percentage === null || percentage === 0) {
    return { background: 'var(--calendar-empty)' }
  }

  const alpha = 0.18 + (percentage / 100) * 0.82
  return { background: `rgba(143, 123, 107, ${alpha})` }
}

function buildWeekColumns(activity) {
  if (!activity?.length) {
    return []
  }

  const dayMap = new Map(activity.map((day) => [day.date, day]))
  const firstDate = parseDate(activity[0].date)
  const lastDate = parseDate(activity[activity.length - 1].date)

  const start = new Date(firstDate)
  start.setDate(start.getDate() - start.getDay())

  const end = new Date(lastDate)
  end.setDate(end.getDate() + (6 - end.getDay()))

  const weeks = []
  const cursor = new Date(start)

  while (cursor <= end) {
    const week = []
    for (let index = 0; index < 7; index += 1) {
      const key = cursor.toISOString().slice(0, 10)
      week.push(dayMap.get(key) ?? null)
      cursor.setDate(cursor.getDate() + 1)
    }
    weeks.push(week)
  }

  return weeks
}

function buildMonthLabels(weeks) {
  const labels = []
  let lastMonth = null

  weeks.forEach((week, index) => {
    const firstDay = week.find(Boolean)
    if (!firstDay) {
      labels.push({ index, label: '' })
      return
    }

    const month = parseDate(firstDay.date).toLocaleDateString(undefined, {
      month: 'short',
    })

    if (month !== lastMonth) {
      labels.push({ index, label: month })
      lastMonth = month
    } else {
      labels.push({ index, label: '' })
    }
  })

  return labels
}

function ActivityCalendar({ activityData, loading }) {
  const weeks = useMemo(
    () => buildWeekColumns(activityData?.activity ?? []),
    [activityData],
  )
  const monthLabels = useMemo(() => buildMonthLabels(weeks), [weeks])

  if (loading) {
    return <p className="activity-calendar-loading">Loading activity…</p>
  }

  if (!activityData || weeks.length === 0) {
    return (
      <p className="activity-calendar-empty">
        Complete habits to start filling your calendar.
      </p>
    )
  }

  return (
    <div className="activity-calendar">
      <div className="activity-calendar-scroll">
        <div
          className="activity-calendar-months"
          style={{ gridTemplateColumns: `repeat(${weeks.length}, var(--cell-size))` }}
        >
          {monthLabels.map((entry) => (
            <span key={`month-${entry.index}`} className="activity-calendar-month">
              {entry.label}
            </span>
          ))}
        </div>

        <div className="activity-calendar-grid">
          <div className="activity-calendar-days" aria-hidden="true">
            <span>M</span>
            <span>W</span>
            <span>F</span>
          </div>

          <div
            className="activity-calendar-weeks"
            style={{ gridTemplateColumns: `repeat(${weeks.length}, var(--cell-size))` }}
          >
            {weeks.map((week, weekIndex) => (
              <div key={`week-${weekIndex}`} className="activity-calendar-week">
                {week.map((day, dayIndex) => (
                  <div
                    key={`${weekIndex}-${dayIndex}`}
                    className={`activity-calendar-cell${day ? '' : ' empty'}`}
                    style={day ? getCellStyle(day.percentage) : undefined}
                    title={formatTooltip(day)}
                    aria-label={day ? formatTooltip(day) : undefined}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="activity-calendar-legend">
        <span>Less</span>
        <div className="activity-calendar-legend-cells">
          <span style={{ background: 'var(--calendar-empty)' }} />
          <span style={getCellStyle(25)} />
          <span style={getCellStyle(50)} />
          <span style={getCellStyle(75)} />
          <span style={getCellStyle(100)} />
        </div>
        <span>More</span>
      </div>
    </div>
  )
}

export default ActivityCalendar
