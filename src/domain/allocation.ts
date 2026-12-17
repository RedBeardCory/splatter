import type { Activity, ChunkIndex } from './types'

/**
 * Splits a whole number of points as evenly as possible.
 * Any remainder goes to the earliest chunks, e.g. 10 over 3 chunks = [4, 3, 3].
 */
export function evenSplit(totalPoints: number, chunkSpan: number): number[] {
  if (chunkSpan <= 0) return []

  const base = Math.floor(totalPoints / chunkSpan)
  const remainder = totalPoints - base * chunkSpan

  const result: number[] = []
  for (let i = 0; i < chunkSpan; i++) {
    result.push(i < remainder ? base + 1 : base)
  }
  return result
}

/** Points per chunk for the activity, one entry for each chunk in its span. */
export function getActivityAllocation(activity: Activity): number[] {
  if (activity.manualAllocation) return activity.manualAllocation
  return evenSplit(activity.totalPoints, activity.chunkSpan)
}

/** Points of the activity's total that are not placed in any sprint, because a custom split adds up to less. */
export function unallocatedPoints(activity: Activity): number {
  return Math.max(0, activity.totalPoints - sum(getActivityAllocation(activity)))
}

export function getLastChunk(activity: Activity): ChunkIndex {
  return activity.startChunk + activity.chunkSpan - 1
}

export function coversChunk(activity: Activity, chunk: ChunkIndex): boolean {
  return chunk >= activity.startChunk && chunk <= getLastChunk(activity)
}

/** Points the activity has in one chunk of the roadmap (0 if the chunk is outside its span). */
export function getPointsInChunk(activity: Activity, chunk: ChunkIndex): number {
  if (!coversChunk(activity, chunk)) return 0
  return getActivityAllocation(activity)[chunk - activity.startChunk] ?? 0
}

export function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}
