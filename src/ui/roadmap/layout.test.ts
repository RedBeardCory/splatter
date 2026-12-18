import { describe, expect, it } from 'vitest'
import { makeActivity, makeTeam, roadmapWith } from '../../test/builders'
import { MAX_CHUNKS } from '../../domain/limits'
import { UNGROUPED_ID, buildRows, buildTeamRows, lastUsedChunk, rowCategory, rowId } from './layout'

describe('grid rows', () => {
  const roadmap = roadmapWith([
    makeActivity({ id: 'grouped' }),
    makeActivity({ id: 'loose-late', featureId: null, startChunk: 4 }),
    makeActivity({ id: 'loose-early', featureId: null, startChunk: 1 }),
  ])

  it('puts activities without a feature in an ungrouped section at the end', () => {
    expect(buildRows(roadmap, new Set(), null).map(rowId)).toEqual([
      'epic-1',
      'feature-1',
      'grouped',
      UNGROUPED_ID,
      'loose-early',
      'loose-late',
    ])
  })

  it('collapses the ungrouped section', () => {
    expect(buildRows(roadmap, new Set([UNGROUPED_ID]), null).map(rowId)).toEqual(['epic-1', 'feature-1', 'grouped', UNGROUPED_ID])
  })

  it('picks the epic, feature and team of the row a new activity is drawn on', () => {
    const rows = buildRows(roadmap, new Set(), null)
    const none = { epicId: null, featureId: null, teamId: null }
    expect(rows.map((row) => rowCategory(row, roadmap))).toEqual([
      { ...none, epicId: 'epic-1' },
      { ...none, epicId: 'epic-1', featureId: 'feature-1' },
      { epicId: 'epic-1', featureId: 'feature-1', teamId: 'team-1' },
      none,
      { ...none, teamId: 'team-1' },
      { ...none, teamId: 'team-1' },
    ])
    expect(rowCategory(undefined, roadmap)).toEqual(none)
  })
})

describe('grid rows grouped by team', () => {
  const roadmap = roadmapWith([
    makeActivity({ id: 'alpha-late', startChunk: 5 }),
    makeActivity({ id: 'beta-work', teamId: 'team-2' }),
    makeActivity({ id: 'alpha-early', startChunk: 1, featureId: null }),
  ])
  roadmap.teams['team-2'] = makeTeam({ id: 'team-2', name: 'Beta' })
  roadmap.teams['team-3'] = makeTeam({ id: 'team-3', name: 'Idle' })

  it('keeps the epic > feature > activity tree inside each team, and lists idle teams', () => {
    expect(buildTeamRows(roadmap, new Set(), null).map(rowId)).toEqual([
      'team-1',
      'team-1/epic-1',
      'team-1/feature-1',
      'alpha-late',
      `team-1/${UNGROUPED_ID}`,
      'alpha-early',
      'team-1/capacity',
      'team-2',
      'team-2/epic-1',
      'team-2/feature-1',
      'beta-work',
      'team-2/capacity',
      'team-3',
      'team-3/capacity',
    ])
  })

  it('collapses an epic under one team without collapsing it under the others', () => {
    expect(buildTeamRows(roadmap, new Set(['team-1/epic-1']), null).map(rowId)).toEqual([
      'team-1',
      'team-1/epic-1',
      `team-1/${UNGROUPED_ID}`,
      'alpha-early',
      'team-1/capacity',
      'team-2',
      'team-2/epic-1',
      'team-2/feature-1',
      'beta-work',
      'team-2/capacity',
      'team-3',
      'team-3/capacity',
    ])
  })

  it('collapses a team down to its heading and capacity, and filters to one team', () => {
    expect(buildTeamRows(roadmap, new Set(['team-1']), null).map(rowId)).toEqual([
      'team-1',
      'team-1/capacity',
      'team-2',
      'team-2/epic-1',
      'team-2/feature-1',
      'beta-work',
      'team-2/capacity',
      'team-3',
      'team-3/capacity',
    ])
    expect(buildTeamRows(roadmap, new Set(), 'team-2').map(rowId)).toEqual([
      'team-2',
      'team-2/epic-1',
      'team-2/feature-1',
      'beta-work',
      'team-2/capacity',
    ])
  })

  it("preselects the team when drawing on a team's capacity row", () => {
    const capacityRow = buildTeamRows(roadmap, new Set(), null).find((row) => row.kind === 'capacity')
    expect(rowCategory(capacityRow, roadmap)).toEqual({ epicId: null, featureId: null, teamId: 'team-1' })
  })

  it('preselects the team, and the epic and feature, of the row a new activity is drawn on', () => {
    const rows = buildTeamRows(roadmap, new Set(), null)
    const none = { epicId: null, featureId: null, teamId: null }
    expect(rows.slice(0, 5).map((row) => rowCategory(row, roadmap))).toEqual([
      { ...none, teamId: 'team-1' },
      { ...none, epicId: 'epic-1', teamId: 'team-1' },
      { epicId: 'epic-1', featureId: 'feature-1', teamId: 'team-1' },
      { epicId: 'epic-1', featureId: 'feature-1', teamId: 'team-1' },
      { ...none, teamId: 'team-1' },
    ])
  })

  it('still shows an activity whose feature is gone, as ungrouped', () => {
    const damaged = roadmapWith([makeActivity({ id: 'orphan', featureId: 'deleted-feature' })])
    expect(buildTeamRows(damaged, new Set(), null).map(rowId)).toEqual(['team-1', `team-1/${UNGROUPED_ID}`, 'orphan', 'team-1/capacity'])
  })
})

describe('grid width', () => {
  it('never draws past the last sprint a roadmap can hold, even for a milestone far in the future', () => {
    const roadmap = roadmapWith()
    roadmap.milestones.m = { id: 'm', label: 'Far away', date: '9999-12-31' }
    expect(lastUsedChunk(roadmap)).toBe(MAX_CHUNKS - 1)
  })
})
