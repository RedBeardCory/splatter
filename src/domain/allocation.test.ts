import { describe, expect, it } from 'vitest'
import { evenSplit, getActivityAllocation, getPointsInChunk } from './allocation'
import { makeActivity } from '../test/builders'

describe('evenSplit', () => {
  it('splits evenly when points divide exactly', () => {
    expect(evenSplit(9, 3)).toEqual([3, 3, 3])
  })

  it('gives the remainder to the earliest chunks', () => {
    expect(evenSplit(10, 3)).toEqual([4, 3, 3])
  })

  it('returns an empty list for a zero span', () => {
    expect(evenSplit(5, 0)).toEqual([])
  })
})

describe('getActivityAllocation', () => {
  it('uses the manual allocation when there is one', () => {
    const activity = makeActivity({ chunkSpan: 2, totalPoints: 6, manualAllocation: [5, 1] })
    expect(getActivityAllocation(activity)).toEqual([5, 1])
  })
})

describe('getPointsInChunk', () => {
  it('returns the points for chunks inside the span and 0 outside', () => {
    const activity = makeActivity({ startChunk: 2, chunkSpan: 2, totalPoints: 8 })
    expect(getPointsInChunk(activity, 1)).toBe(0)
    expect(getPointsInChunk(activity, 2)).toBe(4)
    expect(getPointsInChunk(activity, 3)).toBe(4)
    expect(getPointsInChunk(activity, 4)).toBe(0)
  })
})
