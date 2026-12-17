import type { ChunkIndex, RoadmapSettings, SprintLength, YearMonth } from './types'

/*
 * Sprints are not real dates. Every month holds a fixed number of them (4 weekly or 2 fortnightly),
 * starting with chunk 0 at the beginning of the roadmap's start month. That keeps sprint names
 * like "2027 Jan 3" stable, at the cost of a month being treated as exactly 4 weeks.
 */

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

export function sprintsPerMonth(sprintLength: SprintLength): number {
  return sprintLength === 'weekly' ? 4 : 2
}

export function addMonths(yearMonth: YearMonth, count: number): YearMonth {
  const index = yearMonth.year * 12 + (yearMonth.month - 1) + count
  return { year: Math.floor(index / 12), month: (index % 12) + 1 }
}

function monthsBetween(from: YearMonth, to: YearMonth): number {
  return (to.year - from.year) * 12 + (to.month - from.month)
}

export function formatYearMonth(yearMonth: YearMonth): string {
  return `${MONTH_NAMES[yearMonth.month - 1]} ${yearMonth.year}`
}

export interface SprintPosition {
  /** The month the sprint belongs to. */
  month: YearMonth
  /** 1-based number of the sprint within its month: 1-4 for weekly, 1-2 for fortnightly. */
  number: number
}

export function sprintPosition(chunk: ChunkIndex, startMonth: YearMonth, sprintLength: SprintLength): SprintPosition {
  const perMonth = sprintsPerMonth(sprintLength)
  return { month: addMonths(startMonth, Math.floor(chunk / perMonth)), number: (chunk % perMonth) + 1 }
}

/** The sprint's name, e.g. "2027 Jan 3": year, month, then which sprint of the month it is. */
export function sprintLabel(chunk: ChunkIndex, settings: Pick<RoadmapSettings, 'startMonth' | 'sprintLength'>): string {
  const { month, number } = sprintPosition(chunk, settings.startMonth, settings.sprintLength)
  return `${month.year} ${MONTH_NAMES[month.month - 1]} ${number}`
}

function daysInMonth(yearMonth: YearMonth): number {
  return new Date(Date.UTC(yearMonth.year, yearMonth.month, 0)).getUTCDate()
}

/**
 * Where a calendar date sits on the chunk scale, as a fractional chunk index.
 * The date's month maps onto that month's sprints, in proportion to how far through the month it is.
 */
export function dateToChunkPosition(isoDate: string, startMonth: YearMonth, sprintLength: SprintLength): number {
  const [year, month, day] = isoDate.split('-').map(Number)
  const yearMonth = { year, month }
  const perMonth = sprintsPerMonth(sprintLength)
  return (monthsBetween(startMonth, yearMonth) + (day - 1) / daysInMonth(yearMonth)) * perMonth
}

export interface MonthSpan {
  year: number
  month: number
  label: string
  /** Chunk position where the month starts. */
  start: number
  /** Chunk position where the month ends (clipped to the visible chunk count). */
  end: number
}

/** The months that cover chunks 0..chunkCount, for drawing the month header. */
export function monthSpans(startMonth: YearMonth, sprintLength: SprintLength, chunkCount: number): MonthSpan[] {
  const perMonth = sprintsPerMonth(sprintLength)
  const spans: MonthSpan[] = []
  for (let index = 0; index * perMonth < chunkCount; index++) {
    const month = addMonths(startMonth, index)
    spans.push({
      ...month,
      label: formatYearMonth(month),
      start: index * perMonth,
      end: Math.min((index + 1) * perMonth, chunkCount),
    })
  }
  return spans
}
