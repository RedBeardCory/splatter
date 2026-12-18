import { describe, expect, it } from 'vitest'
import { addEpic } from '../domain/operations/epics'
import { renameRoadmap } from '../domain/operations/settings'
import { findOrphans } from '../domain/integrity'
import { makeActivity, roadmapWith } from '../test/builders'
import { applyChanges, changesMatchRoadmap, diffRoadmaps, getEntity, invertChanges } from './changes'
import { canRedo, createEmptyHistory, recordEdit, redo, undo, type HistoryEntry } from './history'

function metadata(id: string) {
  return { id, timestamp: '2027-01-01T00:00:00Z', author: 'Tester' }
}

describe('changes', () => {
  it('describes created, updated and deleted entities', () => {
    const before = roadmapWith([makeActivity({ id: 'a' }), makeActivity({ id: 'b' })])
    const after = structuredClone(before)
    delete after.activities['a']
    after.activities['b'].name = 'Renamed'
    after.activities['c'] = makeActivity({ id: 'c' })
    after.settings.name = 'New name'

    const changes = diffRoadmaps(before, after)
    expect(changes.map((change) => `${change.collection}:${change.id}`).sort()).toEqual([
      'activities:a',
      'activities:b',
      'activities:c',
      'settings:settings',
    ])
    expect(applyChanges(before, changes)).toEqual(after)
    expect(applyChanges(after, invertChanges(changes))).toEqual(before)
  })

  it('knows whether changes still apply cleanly', () => {
    const before = roadmapWith()
    const changes = diffRoadmaps(before, renameRoadmap(before, 'Other'))
    expect(changesMatchRoadmap(before, changes)).toBe(true)
    expect(changesMatchRoadmap(renameRoadmap(before, 'Different'), changes)).toBe(false)
  })
})

describe('changes to reserved ids', () => {
  it('does not treat inherited properties as existing entities', () => {
    const roadmap = roadmapWith()
    expect(getEntity(roadmap, 'teams', '__proto__')).toBeNull()
    expect(getEntity(roadmap, 'teams', 'constructor')).toBeNull()
    expect(changesMatchRoadmap(roadmap, [{ collection: 'teams', id: '__proto__', before: {} as never, after: null }])).toBe(false)
  })

  it('stores a "__proto__" id as an own entry instead of replacing the prototype', () => {
    const value = JSON.parse('{"evil": {"id": "evil"}}')
    const result = applyChanges(roadmapWith(), [{ collection: 'teams', id: '__proto__', before: null, after: value }])
    expect(Object.getPrototypeOf(result.teams)).toBe(Object.prototype)
    expect((result.teams as Record<string, unknown>).evil).toBeUndefined()
  })
})

describe('broken references', () => {
  it('treats an id inherited from Object.prototype as missing, not as an existing item', () => {
    const roadmap = roadmapWith([makeActivity({ teamId: 'constructor' })])
    expect(findOrphans(roadmap).map((orphan) => orphan.id)).toEqual(['activity-1'])
  })
})

describe('undo and redo', () => {
  const start = roadmapWith()
  const edited = addEpic(start, 'New epic', '#000000')
  const entry: HistoryEntry = {
    ...metadata('edit-1'),
    kind: 'edit',
    description: 'Added epic',
    changes: diffRoadmaps(start, edited),
  }
  const history = recordEdit(createEmptyHistory(), entry)

  it('undoes and redoes an edit while keeping every step in the log', () => {
    const undone = undo(edited, history, metadata('undo-1'))
    expect(undone.roadmap).toEqual(start)
    expect(canRedo(undone.history)).toBe(true)

    const redone = redo(undone.roadmap, undone.history, metadata('redo-1'))
    expect(redone.roadmap).toEqual(edited)
    expect(redone.history.entries.map((e) => e.kind)).toEqual(['edit', 'undo', 'redo'])
  })

  it('clears the redo stack when a new edit is recorded', () => {
    const undone = undo(edited, history, metadata('undo-1'))
    const afterNewEdit = recordEdit(undone.history, { ...entry, id: 'edit-2' })
    expect(canRedo(afterNewEdit)).toBe(false)
  })
})
