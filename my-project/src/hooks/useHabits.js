import { useContext } from 'react'
import { HabitsContext } from '../context/habitsContext'

export function useHabits() {
  const context = useContext(HabitsContext)
  if (!context) {
    throw new Error('useHabits must be used within HabitsProvider')
  }
  return context
}
