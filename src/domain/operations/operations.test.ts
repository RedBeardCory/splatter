import { describe, expect, it } from 'vitest'
import { makeActivity, roadmapWith } from '../../test/builders'
import { placeActivity, setManualAllocation, deleteActivity } from './activities'
import { addDependency } from './dependencies'
import { deleteEpic } from './epics'
import { deleteTeam } from './teams'
import { DomainError } from './collections'
import { unallocatedPoints } from '../allocation'

describe('activity operations', () => {
  it('raises the total when a manual allocation adds up to more', () => {
    const roadmap = roadmapWith([makeActivity({ chunkSpan: 2, totalPoints: 4 })])
    const updated = setManualAllocation(roadmap, 'activity-1', [5, 1])
    expect(updated.activities['activity-1'].totalPoints).toBe(6)
    expect(updated.activities['activity-1'].manualAllocation).toEqual([5, 1])
    expect(unallocatedPoints(updated.activities['activity-1'])).toBe(0)
  })

  it('keeps the total when a manual allocation deliberately adds up to less', () => {
    const roadmap = roadmapWith([makeActivity({ chunkSpan: 2, totalPoints: 10 })])
    const updated = setManualAllocation(roadmap, 'activity-1', [3, 2])
    expect(updated.activities['activity-1'].totalPoints).toBe(10)
    expect(unallocatedPoints(updated.activities['activity-1'])).toBe(5)
  })

  it('leaves nothing unallocated with an even split', () => {
    expect(unallocatedPoints(makeActivity({ chunkSpan: 3, totalPoints: 10 }))).toBe(0)
  })

  it('returns to an even split when the span changes', () => {
    const roadmap = roadmapWith([makeActivity({ chunkSpan: 2, totalPoints: 6, manualAllocation: [5, 1] })])
    const updated = placeActivity(roadmap, 'activity-1', { startChunk: 0, chunkSpan: 3, totalPoints: 6 })
    expect(updated.activities['activity-1'].manualAllocation).toBeNull()
  })

  it('keeps a manual allocation when only the start moves', () => {
    const roadmap = roadmapWith([makeActivity({ chunkSpan: 2, totalPoints: 6, manualAllocation: [5, 1] })])
    const updated = placeActivity(roadmap, 'activity-1', { startChunk: 4, chunkSpan: 2, totalPoints: 6 })
    expect(updated.activities['activity-1'].manualAllocation).toEqual([5, 1])
  })

  it('removes dependencies when an activity is deleted', () => {
    const roadmap = addDependency(roadmapWith([makeActivity({ id: 'a' }), makeActivity({ id: 'b' })]), 'a', 'b')
    expect(Object.keys(deleteActivity(roadmap, 'a').dependencies)).toHaveLength(0)
  })

  it('does not mutate the original roadmap', () => {
    const roadmap = roadmapWith([makeActivity()])
    deleteActivity(roadmap, 'activity-1')
    expect(roadmap.activities['activity-1']).toBeDefined()
  })
})

describe('cascading deletes and rules', () => {
  it('deletes features and activities with their epic', () => {
    const updated = deleteEpic(roadmapWith([makeActivity()]), 'epic-1')
    expect(updated.features).toEqual({})
    expect(updated.activities).toEqual({})
  })

  it('refuses to delete a team that still has activities', () => {
    expect(() => deleteTeam(roadmapWith([makeActivity()]), 'team-1')).toThrow(DomainError)
  })

  it('refuses dependencies that form a loop', () => {
    const roadmap = addDependency(roadmapWith([makeActivity({ id: 'a' }), makeActivity({ id: 'b' })]), 'a', 'b')
    expect(() => addDependency(roadmap, 'b', 'a')).toThrow('loop')
  })
})
