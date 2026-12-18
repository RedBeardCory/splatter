import { describe, expect, it } from 'vitest'
import { createRoadmapDocument } from '../document/roadmapDocument'
import { activityColorFromId } from '../domain/activityColors'
import { roadmapWith, makeActivity } from '../test/builders'
import { exportFileName, exportToJson } from './exportRoadmap'
import { importFromJson } from './importRoadmap'

const now = '2027-03-01T10:00:00.000Z'

function sampleDocument() {
  const document = createRoadmapDocument('original-id', { name: 'Platform 2027', sprintLength: 'weekly', startMonth: { year: 2027, month: 1 } }, now)
  document.branches.main.roadmap = roadmapWith([makeActivity({ manualAllocation: [3] })])
  return document
}

describe('export and import', () => {
  it('round-trips a roadmap under a new id', () => {
    const document = sampleDocument()
    const imported = importFromJson(exportToJson(document, now), 'new-id')
    expect(imported).toEqual({ ...document, id: 'new-id' })
  })

  it('names files with the roadmap name, schema version and date', () => {
    expect(exportFileName(sampleDocument(), now)).toBe('test-roadmap.splatter-v3.2027-03-01.json')
  })

  it.each([
    ['not json', 'not valid JSON'],
    ['{"hello": 1}', 'not a Splatter roadmap file'],
    ['{"format": "splatter-roadmap", "schemaVersion": 99, "document": {}}', 'newer version'],
    ['{"format": "splatter-roadmap", "schemaVersion": 1, "document": {"id": 1}}', 'document.id should be text'],
  ])('rejects %s', (text, message) => {
    expect(() => importFromJson(text, 'id')).toThrow(message)
  })

  it('round-trips an activity that has no feature', () => {
    const document = sampleDocument()
    document.branches.main.roadmap = roadmapWith([makeActivity({ featureId: null })])
    expect(importFromJson(exportToJson(document, now), 'new-id')).toEqual({ ...document, id: 'new-id' })
  })

  it('imports files from schema version 1', () => {
    const exported = JSON.parse(exportToJson(sampleDocument(), now))
    exported.schemaVersion = 1
    expect(importFromJson(JSON.stringify(exported), 'new-id').branches.main.roadmap).toEqual(
      sampleDocument().branches.main.roadmap,
    )
  })

  it('gives activities in schema version 2 files the colour they were already shown in, everywhere they appear', () => {
    const document = sampleDocument()
    const activity = document.branches.main.roadmap.activities['activity-1']
    document.branches.experiment = {
      id: 'experiment',
      name: 'Experiment',
      forkedFromMain: structuredClone(document.branches.main.roadmap),
      roadmap: structuredClone(document.branches.main.roadmap),
      history: {
        entries: [
          {
            id: 'entry-1', kind: 'edit', timestamp: now, author: 'Tester', description: 'Renamed',
            changes: [{ collection: 'activities', id: 'activity-1', before: activity, after: { ...activity, name: 'Renamed' } }],
          },
        ],
        undoStack: ['entry-1'],
        redoStack: [],
      },
    }
    // Strip every stored colour, as a version 2 file has none.
    const exported = JSON.parse(exportToJson(document, now).replaceAll(/,\s*"color": "#3366aa"/g, ''))
    exported.schemaVersion = 2
    expect(JSON.stringify(exported)).not.toContain('#3366aa')

    const imported = importFromJson(JSON.stringify(exported), 'new-id')
    const expected = activityColorFromId('activity-1')
    const { experiment } = imported.branches
    expect(imported.branches.main.roadmap.activities['activity-1'].color).toBe(expected)
    expect(experiment.roadmap.activities['activity-1'].color).toBe(expected)
    expect(experiment.forkedFromMain!.activities['activity-1'].color).toBe(expected)
    const [change] = experiment.history.entries[0].changes
    expect([change.before, change.after].map((value) => (value as { color: string }).color)).toEqual([expected, expected])
    // Epic colours were stored already and are untouched.
    expect(imported.branches.main.roadmap.epics['epic-1'].color).toBe('#3b82f6')
  })

  it('rejects collections that hold a "__proto__" entry', () => {
    const json = exportToJson(sampleDocument(), now).replace('"teams": {', '"teams": {"__proto__": {"evil": {"id": "evil"}},')
    expect(json).toContain('__proto__')
    expect(() => importFromJson(json, 'id')).toThrow('teams.__proto__ should be stored under a different id')
  })

  it.each([
    ['an activity spanning a billion sprints', (r: Record<string, any>) => (r.activities['activity-1'].chunkSpan = 1e9), 'chunkSpan'],
    ['an activity starting past the end', (r: Record<string, any>) => (r.activities['activity-1'].startChunk = 1e9), 'chunkSpan'],
    ['an activity with no sprints', (r: Record<string, any>) => (r.activities['activity-1'].chunkSpan = 0), 'chunkSpan'],
    ['a fractional start', (r: Record<string, any>) => (r.activities['activity-1'].startChunk = 0.5), 'startChunk'],
    ['negative points', (r: Record<string, any>) => (r.activities['activity-1'].totalPoints = -1), 'totalPoints'],
    ['a split with the wrong length', (r: Record<string, any>) => (r.activities['activity-1'].manualAllocation = [1, 2]), 'manualAllocation'],
    ['an activity with no colour', (r: Record<string, any>) => delete r.activities['activity-1'].color, 'color'],
    ['an activity with a named colour', (r: Record<string, any>) => (r.activities['activity-1'].color = 'red'), 'color'],
    ['negative capacity', (r: Record<string, any>) => (r.teams['team-1'].defaultCapacity = -5), 'defaultCapacity'],
    ['a capacity override far in the future', (r: Record<string, any>) => (r.teams['team-1'].capacityOverrides = { 1000000000: 5 }), 'capacityOverrides'],
    ['month 13', (r: Record<string, any>) => (r.settings.startMonth.month = 13), 'startMonth.month'],
    ['a five-digit year', (r: Record<string, any>) => (r.settings.startMonth.year = 10000), 'startMonth.year'],
  ])('rejects %s', (_, change, field) => {
    const exported = JSON.parse(exportToJson(sampleDocument(), now))
    change(exported.document.branches.main.roadmap)
    expect(() => importFromJson(JSON.stringify(exported), 'id')).toThrow(field)
  })

  it.each([
    ['an activity whose team does not exist', (r: Record<string, any>) => (r.activities['activity-1'].teamId = 'gone'), 'activities.activity-1'],
    ['an activity whose feature does not exist', (r: Record<string, any>) => (r.activities['activity-1'].featureId = 'gone'), 'activities.activity-1'],
    ['a feature whose epic does not exist', (r: Record<string, any>) => (r.features['feature-1'].epicId = 'constructor'), 'features.feature-1'],
    ['a dependency on a missing activity', (r: Record<string, any>) => (r.dependencies.d = { id: 'd', predecessorId: 'activity-1', successorId: 'gone' }), 'dependencies.d'],
  ])('rejects %s', (_, change, item) => {
    const exported = JSON.parse(exportToJson(sampleDocument(), now))
    change(exported.document.branches.main.roadmap)
    expect(() => importFromJson(JSON.stringify(exported), 'id')).toThrow(`${item} refers to an item that does not exist`)
  })

  it('rejects activities with the wrong field types', () => {
    const exported = JSON.parse(exportToJson(sampleDocument(), now))
    exported.document.branches.main.roadmap.activities['activity-1'].chunkSpan = 'three'
    expect(() => importFromJson(JSON.stringify(exported), 'id')).toThrow('activities.activity-1.chunkSpan should be a whole number')
  })
})
