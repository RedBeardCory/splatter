import { getOwn } from '../shared/ownKeys'
import type { Roadmap } from './types'

export interface OrphanedItem {
  collection: 'features' | 'activities' | 'dependencies'
  id: string
  name: string
}

/**
 * Items whose parent no longer exists, e.g. an activity whose feature was deleted.
 * Only an item's own entries count, so an id like "constructor" never matches something inherited.
 * This can happen after a merge when one side deleted a parent and the other added a child.
 */
export function findOrphans(roadmap: Roadmap): OrphanedItem[] {
  const orphans: OrphanedItem[] = []

  for (const feature of Object.values(roadmap.features)) {
    if (!getOwn(roadmap.epics, feature.epicId)) {
      orphans.push({ collection: 'features', id: feature.id, name: feature.name })
    }
  }

  const orphanedFeatureIds = new Set(orphans.map((orphan) => orphan.id))
  for (const activity of Object.values(roadmap.activities)) {
    const featureMissing =
      activity.featureId !== null &&
      (!getOwn(roadmap.features, activity.featureId) || orphanedFeatureIds.has(activity.featureId))
    if (featureMissing || !getOwn(roadmap.teams, activity.teamId)) {
      orphans.push({ collection: 'activities', id: activity.id, name: activity.name })
    }
  }

  const orphanedActivityIds = new Set(orphans.filter((o) => o.collection === 'activities').map((o) => o.id))
  for (const dependency of Object.values(roadmap.dependencies)) {
    const isBroken = [dependency.predecessorId, dependency.successorId].some(
      (activityId) => !getOwn(roadmap.activities, activityId) || orphanedActivityIds.has(activityId),
    )
    if (isBroken) {
      orphans.push({ collection: 'dependencies', id: dependency.id, name: 'Dependency' })
    }
  }
  return orphans
}

export function removeOrphans(roadmap: Roadmap): Roadmap {
  const result: Roadmap = {
    ...roadmap,
    features: { ...roadmap.features },
    activities: { ...roadmap.activities },
    dependencies: { ...roadmap.dependencies },
  }
  for (const orphan of findOrphans(roadmap)) {
    delete result[orphan.collection][orphan.id]
  }
  return result
}
