import { describe, expect, it } from 'vitest'
import { capacityStatus, teamCapacityForChunk, teamUtilisationForChunk, findOverallocations } from './capacity'
import { makeActivity, makeTeam, roadmapWith } from '../test/builders'

describe('capacityStatus', () => {
  it.each([
    [0, 10, 'green'],
    [8, 10, 'green'],
    [9, 10, 'amber'],
    [10, 10, 'amber'],
    [11, 10, 'red'],
    [0, 0, 'green'],
    [1, 0, 'red'],
  ] as const)('%i of %i points is %s', (assigned, capacity, expected) => {
    expect(capacityStatus(assigned, capacity)).toBe(expected)
  })
})

describe('team capacity', () => {
  it('uses an override when one exists for the chunk', () => {
    const team = makeTeam({ defaultCapacity: 10, capacityOverrides: { 3: 4 } })
    expect(teamCapacityForChunk(team, 2)).toBe(10)
    expect(teamCapacityForChunk(team, 3)).toBe(4)
  })

  it('adds up points from all of the team activities in a chunk', () => {
    const roadmap = roadmapWith([
      makeActivity({ id: 'a', totalPoints: 6 }),
      makeActivity({ id: 'b', totalPoints: 5 }),
      makeActivity({ id: 'c', totalPoints: 5, teamId: 'other-team' }),
    ])
    const utilisation = teamUtilisationForChunk(roadmap, roadmap.teams['team-1'], 0)
    expect(utilisation).toEqual({ assigned: 11, capacity: 10, status: 'red' })
  })
})

describe('finding over-capacity sprints', () => {
  it('lists each over-capacity sprint with the activities that have points in it', () => {
    // Capacity 10. Sprint 0: 6 + 6 = 12 (over). Sprint 1: 6 + 0 = 6 (fine).
    const roadmap = roadmapWith([
      makeActivity({ id: 'long', chunkSpan: 2, totalPoints: 12 }),
      makeActivity({ id: 'front-loaded', chunkSpan: 2, totalPoints: 6, manualAllocation: [6, 0] }),
      makeActivity({ id: 'other-team', teamId: 'team-2', totalPoints: 50 }),
    ])
    roadmap.teams['team-2'] = makeTeam({ id: 'team-2', defaultCapacity: 100 })

    expect(findOverallocations(roadmap)).toEqual([
      { teamId: 'team-1', chunk: 0, assigned: 12, capacity: 10, activityIds: ['long', 'front-loaded'] },
    ])
  })

  it('uses capacity overrides, and treats any work in a zero-capacity sprint as over', () => {
    const roadmap = roadmapWith(
      [makeActivity({ id: 'a', startChunk: 3, totalPoints: 1 })],
      makeTeam({ capacityOverrides: { 3: 0 } }),
    )
    expect(findOverallocations(roadmap)).toMatchObject([{ chunk: 3, assigned: 1, capacity: 0, activityIds: ['a'] }])
  })

  it('finds nothing when every sprint is at or under capacity', () => {
    expect(findOverallocations(roadmapWith([makeActivity({ totalPoints: 10 })]))).toEqual([])
  })
})
