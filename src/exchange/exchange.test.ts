import { describe, expect, it } from 'vitest'
import { createRoadmapDocument } from '../document/roadmapDocument'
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
    expect(exportFileName(sampleDocument(), now)).toBe('test-roadmap.splatter-v2.2027-03-01.json')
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

  it('rejects activities with the wrong field types', () => {
    const exported = JSON.parse(exportToJson(sampleDocument(), now))
    exported.document.branches.main.roadmap.activities['activity-1'].chunkSpan = 'three'
    expect(() => importFromJson(JSON.stringify(exported), 'id')).toThrow('activities.activity-1.chunkSpan should be a number')
  })
})
