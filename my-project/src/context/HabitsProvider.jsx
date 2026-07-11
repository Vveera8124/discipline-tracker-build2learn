import { useEffect, useMemo, useState } from 'react'
import { getSession } from '../api/auth'
import { addUserHabit, getTodayHabits } from '../api/habits'
import AddHabitModal from '../components/AddHabitModal'
import { HabitsContext } from './habitsContext'

export function HabitsProvider({ children }) {
  const [habits, setHabits] = useState([])
  const [loading, setLoading] = useState(Boolean(getSession()))
  const [addModalOpen, setAddModalOpen] = useState(false)

  async function refreshHabits() {
    const result = await getTodayHabits()
    if (result.success) {
      setHabits(result.data)
    }
    setLoading(false)
    return result
  }

  useEffect(() => {
    if (!getSession()) {
      return undefined
    }

    let cancelled = false
    getTodayHabits().then((result) => {
      if (cancelled) return
      if (result.success) {
        setHabits(result.data)
      }
      setLoading(false)
    })

    return () => {
      cancelled = true
    }
  }, [])

  async function handleAddHabit(habitData) {
    const result = await addUserHabit(null, habitData)
    if (result.success) {
      setHabits(result.data.habits)
    }
    return result
  }

  const value = useMemo(
    () => ({
      habits,
      loading,
      refreshHabits,
      openAddHabit: () => setAddModalOpen(true),
      closeAddHabit: () => setAddModalOpen(false),
    }),
    [habits, loading],
  )

  return (
    <HabitsContext.Provider value={value}>
      {children}
      <AddHabitModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        onAdd={handleAddHabit}
      />
    </HabitsContext.Provider>
  )
}
