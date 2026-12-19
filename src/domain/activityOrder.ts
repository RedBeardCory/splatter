import { getOwn } from '../shared/ownKeys'
import type { Activity, Roadmap } from './types'

/** Stored orders stay within this, so an imported file cannot hold values that lose precision. */
export const MAX_ORDER = 1e9

export function activityOrder(activity: Activity): number {
  return activity.order ?? 0
}

/** The order activities are listed in: by their manual order, then the start sprint, then name. */
export function compareActivities(a: Activity, b: Activity): number {
  return activityOrder(a) - activityOrder(b) || a.startChunk - b.startChunk || a.name.localeCompare(b.name)
}

/**
 * The feature an activity is listed under, or null for the "Ungrouped" section. An activity whose
 * feature or epic no longer exists is listed there too, so it is in that group here as well.
 */
export function orderGroup(roadmap: Roadmap, featureId: string | null): string | null {
  // Ids are not trusted as keys (see ownKeys), so a feature id like "constructor" finds nothing.
  const feature = featureId === null ? undefined : getOwn(roadmap.features, featureId)
  return feature && Object.hasOwn(roadmap.epics, feature.epicId) ? feature.id : null
}

/** The activities listed together, in the order they are listed. */
export function activitiesInGroup(roadmap: Roadmap, group: string | null): Activity[] {
  return Object.values(roadmap.activities)
    .filter((activity) => orderGroup(roadmap, activity.featureId) === group)
    .sort(compareActivities)
}

/** The order that puts a new activity (or one just moved into the group) after all the others. */
export function orderAtEndOfGroup(roadmap: Roadmap, group: string | null, exceptId?: string): number {
  const others = activitiesInGroup(roadmap, group).filter((activity) => activity.id !== exceptId)
  return others.length === 0 ? 0 : Math.max(...others.map(activityOrder)) + 1
}
