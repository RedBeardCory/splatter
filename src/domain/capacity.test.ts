import { describe, expect, it } from 'vitest'
import { capacityStatus, teamCapacityForChunk, teamUtilisationForChunk } from './capacity'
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
