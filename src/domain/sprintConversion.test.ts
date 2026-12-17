import { describe, expect, it } from 'vitest'
import { getActivityAllocation, sum } from './allocation'
import { convertSprintLength } from './sprintConversion'
import { makeActivity, makeTeam, roadmapWith } from '../test/builders'

describe('convertSprintLength', () => {
  it('merges pairs of weeks into fortnights', () => {
    const roadmap = roadmapWith(
      [makeActivity({ startChunk: 1, chunkSpan: 3, totalPoints: 9 })],
      makeTeam({ defaultCapacity: 10, capacityOverrides: { 3: 4 } }),
    )

    const converted = convertSprintLength(roadmap, 'fortnightly')
    const activity = converted.activities['activity-1']

    expect(activity.startChunk).toBe(0)
    expect(activity.chunkSpan).toBe(2)
    expect(getActivityAllocation(activity)).toEqual([3, 6])
    expect(converted.teams['team-1'].defaultCapacity).toBe(20)
    expect(converted.teams['team-1'].capacityOverrides).toEqual({ 1: 14 })
  })

  it('splits fortnights into weeks', () => {
    const roadmap = roadmapWith(
      [makeActivity({ startChunk: 1, chunkSpan: 1, totalPoints: 5 })],
      makeTeam({ defaultCapacity: 20, capacityOverrides: { 1: 6 } }),
    )
    roadmap.settings.sprintLength = 'fortnightly'

    const converted = convertSprintLength(roadmap, 'weekly')
    const activity = converted.activities['activity-1']

    expect(activity.startChunk).toBe(2)
    expect(getActivityAllocation(activity)).toEqual([3, 2])
    expect(converted.teams['team-1'].defaultCapacity).toBe(10)
    expect(converted.teams['team-1'].capacityOverrides).toEqual({ 2: 3, 3: 3 })
  })

  it('preserves activity totals on a round trip', () => {
    const roadmap = roadmapWith([makeActivity({ startChunk: 3, chunkSpan: 5, totalPoints: 17 })])
    const roundTrip = convertSprintLength(convertSprintLength(roadmap, 'fortnightly'), 'weekly')
    expect(sum(getActivityAllocation(roundTrip.activities['activity-1']))).toBe(17)
  })
})
