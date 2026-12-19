import { describe, expect, it } from 'vitest'
import { createRoadmapDocument, type RoadmapDocument } from '../document/roadmapDocument'
import { CURRENT_SCHEMA_VERSION } from '../document/roadmapDocument'
import { makeActivity, roadmapWith } from '../test/builders'
import { InMemoryRoadmapRepository } from './InMemoryRoadmapRepository'
import { DamagedRoadmapError, NewerVersionRoadmapError } from './storedDocument'

function storedDocument(id = 'doc'): RoadmapDocument {
  const document = createRoadmapDocument(id, { name: 'Stored', sprintLength: 'weekly', startMonth: { year: 2027, month: 1 } }, '2027-01-01T00:00:00Z')
  document.branches.main.roadmap = roadmapWith([makeActivity()])
  return document
}

/** Saves the document after `tamper` changes it, as if storage had been edited outside the app. */
async function repositoryWithTampered(tamper: (document: Record<string, any>) => void) {
  const repository = new InMemoryRoadmapRepository()
  const document = structuredClone(storedDocument()) as Record<string, any>
  tamper(document)
  await repository.save(document as RoadmapDocument)
  return repository
}

describe('reading stored roadmaps', () => {
  it('opens an intact roadmap unchanged', async () => {
    const repository = new InMemoryRoadmapRepository()
    await repository.save(storedDocument())
    expect(await repository.get('doc')).toEqual(storedDocument())
  })

  it('upgrades a roadmap saved by an older version of the app', async () => {
    const repository = await repositoryWithTampered((document) => (document.schemaVersion = 1))
    expect((await repository.get('doc'))?.schemaVersion).toBe(CURRENT_SCHEMA_VERSION)
  })

  it.each([
    ['an activity spanning a billion sprints', (d: Record<string, any>) => (d.branches.main.roadmap.activities['activity-1'].chunkSpan = 1e9)],
    ['an activity whose team does not exist', (d: Record<string, any>) => (d.branches.main.roadmap.activities['activity-1'].teamId = 'gone')],
    ['an active branch that does not exist', (d: Record<string, any>) => (d.activeBranchId = 'gone')],
    ['an undo stack naming a missing entry', (d: Record<string, any>) => (d.branches.main.history.undoStack = ['gone'])],
    ['no schema version', (d: Record<string, any>) => delete d.schemaVersion],
    ['a history change to "__proto__"', (d: Record<string, any>) => d.branches.main.history.entries.push({
      id: 'e1', kind: 'edit', timestamp: 'now', author: 'x', description: 'x',
      changes: [{ collection: 'teams', id: '__proto__', before: null, after: { id: '__proto__' } }],
    })],
    ['a history change that undo would turn into a billion-sprint activity', (d: Record<string, any>) => {
      const activity = d.branches.main.roadmap.activities['activity-1']
      d.branches.main.history.entries.push({
        id: 'e1', kind: 'edit', timestamp: 'now', author: 'x', description: 'x',
        changes: [{ collection: 'activities', id: 'activity-1', before: { ...activity, chunkSpan: 1e9 }, after: activity }],
      })
      d.branches.main.history.undoStack = ['e1']
    }],
  ])('refuses to open a roadmap with %s, but still lists it so it can be deleted', async (_, tamper) => {
    const repository = await repositoryWithTampered(tamper)

    await expect(repository.get('doc')).rejects.toThrow(DamagedRoadmapError)
    expect(await repository.list()).toEqual([{ id: 'doc', name: 'Damaged roadmap', updatedAt: '', branchCount: 0, damaged: true }])

    await repository.delete('doc')
    expect(await repository.list()).toEqual([])
  })

  it('tells a roadmap from a newer version of the app apart from a damaged one, and does not change it', async () => {
    const repository = await repositoryWithTampered((document) => (document.schemaVersion = CURRENT_SCHEMA_VERSION + 1))

    await expect(repository.get('doc')).rejects.toThrow(NewerVersionRoadmapError)
    expect(await repository.list()).toEqual([
      { id: 'doc', name: 'Roadmap from a newer version', updatedAt: '', branchCount: 0, damaged: true, newerVersion: true },
    ])
  })

  it('leaves out stored values without an id the app could use', async () => {
    const repository = new InMemoryRoadmapRepository()
    await repository.save({ id: 42 } as never)
    expect(await repository.list()).toEqual([])
  })
})
