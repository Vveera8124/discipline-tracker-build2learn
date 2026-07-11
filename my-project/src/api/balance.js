import { apiFetch } from './client'

export async function getWeeklyBalance() {
  return apiFetch('/balance/weekly')
}
