import { useMemo, useState } from 'react'
import { getSession } from '../api/auth'
import { addUserHabit, getUserHabits } from '../api/habits'
import AddHabitModal from '../components/AddHabitModal'
import { HabitsContext } from './habitsContext'

export function HabitsProvider({ children }) {
  const session = getSession()
  const userId = session?.user?.id
  const [habits, setHabits] = useState(() => getUserHabits(userId))
  const [addModalOpen, setAddModalOpen] = useState(false)

  async function handleAddHabit(habitData) {
    const result = await addUserHabit(userId, habitData)
    if (result.success) {
      setHabits(result.data.habits)
    }
    return result
  }

  const value = useMemo(
    () => ({
      habits,
      openAddHabit: () => setAddModalOpen(true),
      closeAddHabit: () => setAddModalOpen(false),
    }),
    [habits],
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
