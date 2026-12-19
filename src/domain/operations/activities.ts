import { isHexColor } from '../activityColors'
import { MAX_ORDER, activitiesInGroup, activityOrder, orderAtEndOfGroup, orderGroup } from '../activityOrder'
import { sum } from '../allocation'
import { createId } from '../ids'
import { MAX_CHUNKS } from '../limits'
import type { Activity, ChunkIndex, Roadmap } from '../types'
import { DomainError, putEntity, removeEntities, requireEntity, requireName, toWholeNumber } from './collections'

export interface ActivityDetails {
  name: string
  featureId: string | null
  teamId: string
  color: string
}

function requireColor(color: string): string {
  if (!isHexColor(color)) throw new DomainError('Choose a colour for the activity')
  return color.toLowerCase()
}

export interface ActivityPlacement {
  startChunk: ChunkIndex
  chunkSpan: number
  totalPoints: number
}

/** Keeps the activity inside the timeline: at least one sprint long and ending before MAX_CHUNKS. */
function clampToTimeline(startChunk: number, chunkSpan: number): { startChunk: ChunkIndex; chunkSpan: number } {
  const span = Math.min(MAX_CHUNKS, toWholeNumber(chunkSpan, 1))
  return { startChunk: Math.min(MAX_CHUNKS - span, toWholeNumber(startChunk, 0)), chunkSpan: span }
}

export function addActivity(roadmap: Roadmap, details: ActivityDetails, placement: ActivityPlacement): Roadmap {
  if (details.featureId !== null) requireEntity(roadmap, 'features', details.featureId)
  requireEntity(roadmap, 'teams', details.teamId)

  const activity: Activity = {
    id: createId(),
    name: requireName(details.name),
    featureId: details.featureId,
    teamId: details.teamId,
    ...clampToTimeline(placement.startChunk, placement.chunkSpan),
    totalPoints: toWholeNumber(placement.totalPoints, 0),
    manualAllocation: null,
    color: requireColor(details.color),
    order: orderAtEndOfGroup(roadmap, orderGroup(roadmap, details.featureId)),
  }
  return putEntity(roadmap, 'activities', activity)
}

export function updateActivityDetails(roadmap: Roadmap, activityId: string, details: ActivityDetails): Roadmap {
  const activity = requireEntity(roadmap, 'activities', activityId)
  if (details.featureId !== null) requireEntity(roadmap, 'features', details.featureId)
  requireEntity(roadmap, 'teams', details.teamId)

  // Its place is only meaningful among the activities it was listed with, so moving it to another
  // feature puts it last there.
  const newGroup = orderGroup(roadmap, details.featureId)
  const changedGroup = newGroup !== orderGroup(roadmap, activity.featureId)

  return putEntity(roadmap, 'activities', {
    ...activity,
    name: requireName(details.name),
    featureId: details.featureId,
    teamId: details.teamId,
    color: requireColor(details.color),
    ...(changedGroup ? { order: orderAtEndOfGroup(roadmap, newGroup, activity.id) } : {}),
  })
}

/**
 * Lists the activity directly after `afterId`, or first when that is null, among the activities
 * under the same feature (or all the ungrouped ones). Only the activity moves, unless the orders in
 * the group have run out of room or tie, when the whole group is renumbered. A team view hides the
 * other teams' activities: `afterId` is then the activity above it that is shown.
 */
export function reorderActivity(roadmap: Roadmap, activityId: string, afterId: string | null): Roadmap {
  const activity = requireEntity(roadmap, 'activities', activityId)
  const group = activitiesInGroup(roadmap, orderGroup(roadmap, activity.featureId))
  const siblings = group.filter((other) => other.id !== activityId)

  let index = 0
  if (afterId !== null) {
    const afterIndex = siblings.findIndex((other) => other.id === afterId)
    if (afterIndex < 0) throw new DomainError('An activity can only be moved among the ones listed with it')
    index = afterIndex + 1
  }
  if (group.findIndex((other) => other.id === activityId) === index) return roadmap

  const above = siblings[index - 1]
  const below = siblings[index]
  const between = above && below ? (activityOrder(above) + activityOrder(below)) / 2 : above ? activityOrder(above) + 1 : below ? activityOrder(below) - 1 : 0
  const fits =
    Math.abs(between) <= MAX_ORDER && (!above || between > activityOrder(above)) && (!below || between < activityOrder(below))
  if (fits) return putEntity(roadmap, 'activities', { ...activity, order: between })

  // No value fits between the neighbours: number the whole group again, in the new order.
  const sequence = [...siblings.slice(0, index), activity, ...siblings.slice(index)]
  const activities = { ...roadmap.activities }
  sequence.forEach((member, position) => {
    if (member.order !== position) activities[member.id] = { ...member, order: position }
  })
  return { ...roadmap, activities }
}

/** Moves the activity to a new start chunk. Its per-chunk allocation moves with it. */
export function moveActivity(roadmap: Roadmap, activityId: string, startChunk: ChunkIndex): Roadmap {
  const activity = requireEntity(roadmap, 'activities', activityId)
  return putEntity(roadmap, 'activities', { ...activity, ...clampToTimeline(startChunk, activity.chunkSpan) })
}

/**
 * Changes where the activity sits, how long it runs and its total points.
 * If the span or total changes, any manual allocation is discarded and points are split evenly again.
 */
export function placeActivity(roadmap: Roadmap, activityId: string, placement: ActivityPlacement): Roadmap {
  const activity = requireEntity(roadmap, 'activities', activityId)
  const { startChunk, chunkSpan } = clampToTimeline(placement.startChunk, placement.chunkSpan)
  const totalPoints = toWholeNumber(placement.totalPoints, 0)
  const shapeChanged = chunkSpan !== activity.chunkSpan || totalPoints !== activity.totalPoints

  return putEntity(roadmap, 'activities', {
    ...activity,
    startChunk,
    chunkSpan,
    totalPoints,
    manualAllocation: shapeChanged ? null : activity.manualAllocation,
  })
}

/**
 * Sets the points for every chunk of the activity by hand.
 * The total is kept, so a split can deliberately leave points unallocated (see unallocatedPoints).
 * A split that adds up to more than the total raises the total to match.
 */
export function setManualAllocation(roadmap: Roadmap, activityId: string, allocation: number[]): Roadmap {
  const activity = requireEntity(roadmap, 'activities', activityId)
  if (allocation.length !== activity.chunkSpan) {
    throw new DomainError('The allocation must have one value for each chunk of the activity')
  }

  const cleaned = allocation.map((points) => toWholeNumber(points, 0))
  const totalPoints = Math.max(activity.totalPoints, sum(cleaned))
  return putEntity(roadmap, 'activities', { ...activity, manualAllocation: cleaned, totalPoints })
}

export function resetToEvenAllocation(roadmap: Roadmap, activityId: string): Roadmap {
  const activity = requireEntity(roadmap, 'activities', activityId)
  return putEntity(roadmap, 'activities', { ...activity, manualAllocation: null })
}

/** Deletes the activity and any dependencies that involve it. */
export function deleteActivity(roadmap: Roadmap, activityId: string): Roadmap {
  const relatedDependencyIds = Object.values(roadmap.dependencies)
    .filter((dependency) => dependency.predecessorId === activityId || dependency.successorId === activityId)
    .map((dependency) => dependency.id)

  const withoutDependencies = removeEntities(roadmap, 'dependencies', relatedDependencyIds)
  return removeEntities(withoutDependencies, 'activities', [activityId])
}
