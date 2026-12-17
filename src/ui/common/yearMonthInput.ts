import type { YearMonth } from '../../domain/types'

/** Converts between YearMonth and the "yyyy-mm" string used by <input type="month">. */
export function yearMonthToInput(yearMonth: YearMonth): string {
  return `${yearMonth.year}-${String(yearMonth.month).padStart(2, '0')}`
}

export function inputToYearMonth(value: string): YearMonth | null {
  const [year, month] = value.split('-').map(Number)
  if (!year || !month) return null
  return { year, month }
}

export function currentYearMonth(): YearMonth {
  const now = new Date()
  return { year: now.getFullYear(), month: now.getMonth() + 1 }
}
