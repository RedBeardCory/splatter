import { describe, expect, it } from 'vitest'
import { dateToChunkPosition, monthSpans, sprintLabel } from './timelineScale'

const january2027 = { year: 2027, month: 1 }

describe('sprintLabel', () => {
  it('numbers weekly sprints 1 to 4 within each month', () => {
    const settings = { startMonth: { year: 2026, month: 12 }, sprintLength: 'weekly' as const }
    expect([0, 3, 4, 7, 8].map((chunk) => sprintLabel(chunk, settings))).toEqual([
      '2026 Dec 1',
      '2026 Dec 4',
      '2027 Jan 1',
      '2027 Jan 4',
      '2027 Feb 1',
    ])
  })

  it('numbers fortnightly sprints 1 and 2 within each month', () => {
    const settings = { startMonth: january2027, sprintLength: 'fortnightly' as const }
    expect([0, 1, 2, 23, 24].map((chunk) => sprintLabel(chunk, settings))).toEqual([
      '2027 Jan 1',
      '2027 Jan 2',
      '2027 Feb 1',
      '2027 Dec 2',
      '2028 Jan 1',
    ])
  })
})

describe('dateToChunkPosition', () => {
  it('places the first of the start month at chunk 0', () => {
    expect(dateToChunkPosition('2027-01-01', january2027, 'weekly')).toBe(0)
  })

  it('places the first of each month at the start of its first sprint', () => {
    expect(dateToChunkPosition('2027-03-01', january2027, 'weekly')).toBe(8)
    expect(dateToChunkPosition('2027-03-01', january2027, 'fortnightly')).toBe(4)
  })

  it('places dates within a month in proportion to how far through it they are', () => {
    expect(dateToChunkPosition('2027-02-15', january2027, 'weekly')).toBe(6)
    expect(dateToChunkPosition('2027-01-16', january2027, 'fortnightly')).toBeCloseTo(30 / 31)
  })

  it('gives negative positions before the start month', () => {
    expect(dateToChunkPosition('2026-12-01', january2027, 'weekly')).toBe(-4)
  })
})

describe('monthSpans', () => {
  it('gives each month its sprints, across a year boundary, clipped to the visible chunks', () => {
    const spans = monthSpans({ year: 2026, month: 12 }, 'weekly', 6)
    expect(spans).toEqual([
      { year: 2026, month: 12, label: 'Dec 2026', start: 0, end: 4 },
      { year: 2027, month: 1, label: 'Jan 2027', start: 4, end: 6 },
    ])
  })
})
