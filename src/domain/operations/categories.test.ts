import { describe, expect, it } from 'vitest'
import { makeActivity, roadmapWith } from '../../test/builders'
import { findOrphans } from '../integrity'
import { addActivity } from './activities'
import { resolveCategory, type ActivityCategory } from './categories'
import { DomainError } from './collections'

const color = '#10b981'
const placement = { startChunk: 2, chunkSpan: 3, totalPoints: 9 }

function category(epic: ActivityCategory['epic'], feature: ActivityCategory['feature']): ActivityCategory {
  return { epic, feature, newEpicColor: color }
}

describe('activity categories', () => {
  it('leaves an activity ungrouped when no epic is chosen', () => {
    const roadmap = roadmapWith()
    const result = resolveCategory(roadmap, category({ kind: 'none' }, { kind: 'none' }))
    expect(result).toEqual({ roadmap, featureId: null })

    const withActivity = addActivity(result.roadmap, { name: 'Spike', teamId: 'team-1', featureId: null, color: '#3366aa' }, placement)
    const [activity] = Object.values(withActivity.activities)
    expect(activity).toMatchObject({ name: 'Spike', featureId: null, startChunk: 2, chunkSpan: 3 })
    expect(findOrphans(withActivity)).toEqual([])
  })

  it('uses an existing epic and feature', () => {
    const result = resolveCategory(roadmapWith(), category({ kind: 'existing', id: 'epic-1' }, { kind: 'existing', id: 'feature-1' }))
    expect(result.featureId).toBe('feature-1')
  })

  it('creates a new feature in an existing epic', () => {
    const result = resolveCategory(roadmapWith(), category({ kind: 'existing', id: 'epic-1' }, { kind: 'new', name: 'Refunds' }))
    expect(result.roadmap.features[result.featureId!]).toEqual({ id: result.featureId, epicId: 'epic-1', name: 'Refunds' })
  })

  it('creates a new epic and feature together', () => {
    const result = resolveCategory(roadmapWith(), category({ kind: 'new', name: 'Search' }, { kind: 'new', name: 'Indexing' }))
    const feature = result.roadmap.features[result.featureId!]
    expect(feature.name).toBe('Indexing')
    expect(result.roadmap.epics[feature.epicId]).toEqual({ id: feature.epicId, name: 'Search', color })
  })

  it.each<[string, ActivityCategory]>([
    ['a feature without an epic', category({ kind: 'none' }, { kind: 'existing', id: 'feature-1' })],
    ['an epic without a feature', category({ kind: 'existing', id: 'epic-1' }, { kind: 'none' })],
    ['a feature from another epic', category({ kind: 'new', name: 'Other' }, { kind: 'existing', id: 'feature-1' })],
    ['a new epic with no name', category({ kind: 'new', name: '  ' }, { kind: 'new', name: 'Feature' })],
  ])('refuses %s', (_, choice) => {
    expect(() => resolveCategory(roadmapWith(), choice)).toThrow(DomainError)
  })

  it('does not treat an ungrouped activity as orphaned', () => {
    expect(findOrphans(roadmapWith([makeActivity({ featureId: null })]))).toEqual([])
  })
})
