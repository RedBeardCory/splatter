import { deepEqual } from '../shared/deepEqual'
import { getOwn } from '../shared/ownKeys'
import { COLLECTION_NAMES, type CollectionName, type Roadmap, type RoadmapSettings } from '../domain/types'

/** Settings are treated as a single entity so they can be tracked like everything else. */
export type ChangeTarget = CollectionName | 'settings'
export const SETTINGS_ID = 'settings'

export type EntityValue = Roadmap[CollectionName][string] | RoadmapSettings

/**
 * One entity that changed. `before` is null when it was created, `after` is null when it was deleted.
 * Every edit, undo, merge and remote edit is described as a list of these.
 */
export interface EntityChange {
  collection: ChangeTarget
  id: string
  before: EntityValue | null
  after: EntityValue | null
}

export function getEntity(roadmap: Roadmap, collection: ChangeTarget, id: string): EntityValue | null {
  if (collection === 'settings') return roadmap.settings
  return getOwn<EntityValue>(roadmap[collection], id) ?? null
}

export function diffRoadmaps(before: Roadmap, after: Roadmap): EntityChange[] {
  const changes: EntityChange[] = []

  if (!deepEqual(before.settings, after.settings)) {
    changes.push({ collection: 'settings', id: SETTINGS_ID, before: before.settings, after: after.settings })
  }

  for (const collection of COLLECTION_NAMES) {
    if (before[collection] === after[collection]) continue

    const ids = new Set([...Object.keys(before[collection]), ...Object.keys(after[collection])])
    for (const id of ids) {
      const beforeValue = before[collection][id] ?? null
      const afterValue = after[collection][id] ?? null
      if (!deepEqual(beforeValue, afterValue)) {
        changes.push({ collection, id, before: beforeValue, after: afterValue })
      }
    }
  }
  return changes
}

/** Sets one entity to a value, or removes it when the value is null. */
export function setEntity(roadmap: Roadmap, collection: ChangeTarget, id: string, value: EntityValue | null): Roadmap {
  if (collection === 'settings') {
    if (value === null) return roadmap
    return { ...roadmap, settings: value as RoadmapSettings }
  }

  if (value === null) {
    const entities: Record<string, unknown> = { ...roadmap[collection] }
    delete entities[id]
    return { ...roadmap, [collection]: entities }
  }
  // A computed key in an object literal always creates an own property, even for "__proto__",
  // whereas `entities[id] = value` would replace the object's prototype.
  return { ...roadmap, [collection]: { ...roadmap[collection], [id]: value } }
}

export function applyChanges(roadmap: Roadmap, changes: EntityChange[]): Roadmap {
  let result = roadmap
  for (const change of changes) {
    result = setEntity(result, change.collection, change.id, change.after)
  }
  return result
}

/** The changes that undo the given changes. */
export function invertChanges(changes: EntityChange[]): EntityChange[] {
  return changes
    .map((change) => ({ ...change, before: change.after, after: change.before }))
    .reverse()
}

/** True when every change's `before` matches the roadmap, i.e. the changes can be applied cleanly. */
export function changesMatchRoadmap(roadmap: Roadmap, changes: EntityChange[]): boolean {
  return changes.every((change) => deepEqual(getEntity(roadmap, change.collection, change.id), change.before))
}
