import { describe, expect, it } from 'vitest'
import { makeActivity, makeTeam, roadmapWith } from '../../test/builders'
import { UNGROUPED_ID, buildRows, buildTeamRows, rowCategory, rowId } from './layout'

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
    makeActivity({ id: 'beta-work', teamId: 'team-2', featureId: null }),
    makeActivity({ id: 'alpha-early', startChunk: 1, featureId: null }),
  ])
  roadmap.teams['team-2'] = makeTeam({ id: 'team-2', name: 'Beta' })
  roadmap.teams['team-3'] = makeTeam({ id: 'team-3', name: 'Idle' })

  it("lists each team, including idle ones, with its activities in start order", () => {
    expect(buildTeamRows(roadmap, new Set(), null).map(rowId)).toEqual([
      'team-1',
      'alpha-early',
      'alpha-late',
      'team-2',
      'beta-work',
      'team-3',
    ])
  })

  it('looks up the epic and feature of each activity for its label', () => {
    const rows = buildTeamRows(roadmap, new Set(), null)
    const late = rows.find((row) => rowId(row) === 'alpha-late')
    expect(late).toMatchObject({ groupedBy: 'team', epic: { id: 'epic-1' }, feature: { id: 'feature-1' } })
    const early = rows.find((row) => rowId(row) === 'alpha-early')
    expect(early).toMatchObject({ epic: null, feature: null })
  })

  it('collapses a team and filters to one team', () => {
    expect(buildTeamRows(roadmap, new Set(['team-1']), null).map(rowId)).toEqual(['team-1', 'team-2', 'beta-work', 'team-3'])
    expect(buildTeamRows(roadmap, new Set(), 'team-2').map(rowId)).toEqual(['team-2', 'beta-work'])
  })

  it('preselects the team of the row a new activity is drawn on', () => {
    const [teamRow] = buildTeamRows(roadmap, new Set(), null)
    expect(rowCategory(teamRow, roadmap)).toEqual({ epicId: null, featureId: null, teamId: 'team-1' })
  })
})
