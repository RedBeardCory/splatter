import { describe, expect, it } from 'vitest'
import { activitiesInGroup, orderGroup } from '../activityOrder'
import { makeActivity, roadmapWith } from '../../test/builders'
import type { Roadmap } from '../types'
import { addActivity, reorderActivity, updateActivityDetails } from './activities'
import { DomainError } from './collections'

const ids = (roadmap: Roadmap, group: string | null = 'feature-1') => activitiesInGroup(roadmap, group).map((activity) => activity.id)

/** Three activities that, before any reordering, are listed by start sprint: a, b, c. */
function abc(extra: Partial<Parameters<typeof makeActivity>[0]> = {}) {
  return roadmapWith([
    makeActivity({ id: 'a', name: 'A', startChunk: 0, ...extra }),
    makeActivity({ id: 'b', name: 'B', startChunk: 1, ...extra }),
    makeActivity({ id: 'c', name: 'C', startChunk: 2, ...extra }),
  ])
}

describe('reordering activities', () => {
  it('lists activities saved before ordering existed by start sprint, then name', () => {
    const roadmap = roadmapWith([
      makeActivity({ id: 'late', name: 'Late', startChunk: 3 }),
      makeActivity({ id: 'b', name: 'B', startChunk: 1 }),
      makeActivity({ id: 'a', name: 'A', startChunk: 1 }),
    ])
    expect(ids(roadmap)).toEqual(['a', 'b', 'late'])
  })

  it('moves an activity after another', () => {
    const roadmap = reorderActivity(abc(), 'c', 'a')
    expect(ids(roadmap)).toEqual(['a', 'c', 'b'])
  })

  it('moves an activity to the top with a null "after"', () => {
    expect(ids(reorderActivity(abc(), 'c', null))).toEqual(['c', 'a', 'b'])
  })

  it('moves an activity to the bottom', () => {
    expect(ids(reorderActivity(abc(), 'a', 'c'))).toEqual(['b', 'c', 'a'])
  })

  it('changes only the moved activity once the group has been numbered', () => {
    const numbered = reorderActivity(abc(), 'c', null) // renumbers: c, a, b
    const moved = reorderActivity(numbered, 'b', 'c')
    expect(ids(moved)).toEqual(['c', 'b', 'a'])
    expect(moved.activities.c).toBe(numbered.activities.c)
    expect(moved.activities.a).toBe(numbered.activities.a)
  })

  it('returns the roadmap itself when the activity is already there', () => {
    const roadmap = abc()
    expect(reorderActivity(roadmap, 'b', 'a')).toBe(roadmap)
    expect(reorderActivity(roadmap, 'a', null)).toBe(roadmap)
  })

  it('keeps the order through any number of moves into the same gap', () => {
    // Always moving the last activity between the first two halves the gap each time, until no
    // number fits between the neighbours and the group is numbered again.
    let roadmap = reorderActivity(abc(), 'c', null)
    const expected = ['c', 'a', 'b']
    for (let move = 0; move < 120; move++) {
      const last = expected.pop() as string
      expected.splice(1, 0, last)
      roadmap = reorderActivity(roadmap, last, expected[0])
      expect(ids(roadmap)).toEqual(expected)
    }
    for (const activity of Object.values(roadmap.activities)) expect(Math.abs(activity.order ?? 0)).toBeLessThan(1e9)
  })

  it('moves among the visible activities when other teams are hidden between them', () => {
    const roadmap = roadmapWith([
      makeActivity({ id: 'a1', name: 'A1', teamId: 'team-1', order: 0 }),
      makeActivity({ id: 'b1', name: 'B1', teamId: 'team-2', order: 1 }),
      makeActivity({ id: 'a2', name: 'A2', teamId: 'team-1', order: 2 }),
    ])
    // Team 1's view shows a1 then a2. Dragging a2 above a1 puts it first.
    expect(ids(reorderActivity(roadmap, 'a2', null))).toEqual(['a2', 'a1', 'b1'])
    // Dropping a1 after a2 puts it directly below it.
    expect(ids(reorderActivity(roadmap, 'a1', 'a2'))).toEqual(['b1', 'a2', 'a1'])
  })

  it('reorders the ungrouped activities among themselves', () => {
    const roadmap = roadmapWith([
      makeActivity({ id: 'x', name: 'X', featureId: null, startChunk: 0 }),
      makeActivity({ id: 'y', name: 'Y', featureId: null, startChunk: 1 }),
      makeActivity({ id: 'grouped' }),
    ])
    expect(ids(reorderActivity(roadmap, 'y', null), null)).toEqual(['y', 'x'])
    expect(ids(reorderActivity(roadmap, 'y', null))).toEqual(['grouped'])
  })

  it('refuses to move an activity next to one listed somewhere else', () => {
    const roadmap = roadmapWith([makeActivity({ id: 'a' }), makeActivity({ id: 'loose', featureId: null })])
    expect(() => reorderActivity(roadmap, 'a', 'loose')).toThrow(DomainError)
    expect(() => reorderActivity(roadmap, 'a', 'missing')).toThrow(DomainError)
    expect(() => reorderActivity(roadmap, 'missing', null)).toThrow(DomainError)
    expect(() => reorderActivity(roadmap, 'a', 'a')).toThrow(DomainError)
  })
})

describe('where activities start out in the order', () => {
  const details = { name: 'New', featureId: 'feature-1', teamId: 'team-1', color: '#3366aa' }
  const placement = { startChunk: 0, chunkSpan: 1, totalPoints: 1 }

  it('puts a new activity last in its feature, whatever sprint it starts in', () => {
    const roadmap = addActivity(abc(), details, placement)
    const added = Object.values(roadmap.activities).find((activity) => activity.name === 'New')!
    expect(ids(roadmap)).toEqual(['a', 'b', 'c', added.id])
  })

  it('puts the first activity of a feature first, and the next one after it', () => {
    const first = addActivity(roadmapWith(), details, placement)
    const second = addActivity(first, { ...details, name: 'Newer' }, { ...placement, startChunk: 0 })
    expect(activitiesInGroup(second, 'feature-1').map((activity) => activity.name)).toEqual(['New', 'Newer'])
  })

  it('puts an activity last when it is moved to another feature', () => {
    let roadmap = abc()
    roadmap.features['feature-2'] = { id: 'feature-2', epicId: 'epic-1', name: 'Second' }
    roadmap.activities.other = makeActivity({ id: 'other', featureId: 'feature-2', order: 5 })
    roadmap = updateActivityDetails(roadmap, 'a', { name: 'A', featureId: 'feature-2', teamId: 'team-1', color: '#3366aa' })
    expect(ids(roadmap, 'feature-2')).toEqual(['other', 'a'])
    expect(ids(roadmap)).toEqual(['b', 'c'])
  })

  it('keeps an activity where it is when only its name changes', () => {
    const reordered = reorderActivity(abc(), 'c', null)
    const renamed = updateActivityDetails(reordered, 'c', { name: 'Renamed', featureId: 'feature-1', teamId: 'team-1', color: '#3366aa' })
    expect(ids(renamed)).toEqual(['c', 'a', 'b'])
  })
})

describe('ids that are not trusted as keys', () => {
  it('lists an activity under "constructor" as ungrouped instead of finding the inherited property', () => {
    const roadmap = roadmapWith([makeActivity({ id: 'odd', featureId: 'constructor' })])
    expect(orderGroup(roadmap, 'constructor')).toBeNull()
    expect(orderGroup(roadmap, '__proto__')).toBeNull()
    expect(ids(roadmap, null)).toEqual(['odd'])
  })
})
