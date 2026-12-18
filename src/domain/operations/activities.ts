import { isHexColor } from '../activityColors'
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
  }
  return putEntity(roadmap, 'activities', activity)
}

export function updateActivityDetails(roadmap: Roadmap, activityId: string, details: ActivityDetails): Roadmap {
  const activity = requireEntity(roadmap, 'activities', activityId)
  if (details.featureId !== null) requireEntity(roadmap, 'features', details.featureId)
  requireEntity(roadmap, 'teams', details.teamId)

  return putEntity(roadmap, 'activities', {
    ...activity,
    name: requireName(details.name),
    featureId: details.featureId,
    teamId: details.teamId,
    color: requireColor(details.color),
  })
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
