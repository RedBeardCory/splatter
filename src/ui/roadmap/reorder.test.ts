import { describe, expect, it } from 'vitest'
import { makeActivity, makeTeam, roadmapWith } from '../../test/builders'
import { ROW_HEIGHT, buildRows, buildTeamRows, rowId } from './layout'
import { clampDragOffset, dropIndex } from './useRowReorder'

describe('grid rows with a manual order', () => {
  const roadmap = roadmapWith([
    makeActivity({ id: 'early', name: 'Early', startChunk: 0, order: 2 }),
    makeActivity({ id: 'late', name: 'Late', startChunk: 9, order: 0 }),
    makeActivity({ id: 'middle', name: 'Middle', startChunk: 4, order: 1 }),
  ])

  it('lists activities in their order, not by start sprint', () => {
    expect(buildRows(roadmap, new Set(), null).map(rowId)).toEqual(['epic-1', 'feature-1', 'late', 'middle', 'early'])
  })

  it('keeps that order inside each team when grouped by team', () => {
    const withTeams = roadmapWith([
      makeActivity({ id: 'a1', teamId: 'team-1', order: 2 }),
      makeActivity({ id: 'b1', teamId: 'team-2', order: 1 }),
      makeActivity({ id: 'a2', teamId: 'team-1', order: 0 }),
    ])
    withTeams.teams['team-2'] = makeTeam({ id: 'team-2', name: 'Team Two' })
    expect(buildTeamRows(withTeams, new Set(), null).map(rowId)).toEqual([
      'team-1', 'team-1/epic-1', 'team-1/feature-1', 'a2', 'a1', 'team-1/capacity',
      'team-2', 'team-2/epic-1', 'team-2/feature-1', 'b1', 'team-2/capacity',
    ])
  })

  it('lists activities saved without an order by start sprint, as before', () => {
    const legacy = roadmapWith([
      makeActivity({ id: 'second', name: 'Second', startChunk: 3 }),
      makeActivity({ id: 'first', name: 'First', startChunk: 1 }),
    ])
    expect(buildRows(legacy, new Set(), null).map(rowId)).toEqual(['epic-1', 'feature-1', 'first', 'second'])
  })
})

describe('dragging a row', () => {
  it('cannot be dragged past the first or last row it can be ordered with', () => {
    expect(clampDragOffset(-500, 1, 4)).toBe(-ROW_HEIGHT)
    expect(clampDragOffset(500, 1, 4)).toBe(2 * ROW_HEIGHT)
    expect(clampDragOffset(10, 1, 4)).toBe(10)
  })

  it('lands on the nearest whole row', () => {
    expect(dropIndex(0, 2, 5)).toBe(2)
    expect(dropIndex(ROW_HEIGHT * 0.4, 2, 5)).toBe(2)
    expect(dropIndex(ROW_HEIGHT * 0.6, 2, 5)).toBe(3)
    expect(dropIndex(-ROW_HEIGHT * 1.6, 2, 5)).toBe(0)
    expect(dropIndex(-9999, 2, 5)).toBe(0)
    expect(dropIndex(9999, 2, 5)).toBe(4)
  })
})
