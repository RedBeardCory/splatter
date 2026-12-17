import { getPointsInChunk } from './allocation'
import type { ChunkIndex, Roadmap, Team } from './types'

export type CapacityStatus = 'green' | 'amber' | 'red'

/** Utilisation above this ratio (but not over capacity) is shown as amber. */
export const AMBER_THRESHOLD = 0.8

export function teamCapacityForChunk(team: Team, chunk: ChunkIndex): number {
  return team.capacityOverrides[chunk] ?? team.defaultCapacity
}

export function assignedPointsForChunk(roadmap: Roadmap, teamId: string, chunk: ChunkIndex): number {
  let total = 0
  for (const activity of Object.values(roadmap.activities)) {
    if (activity.teamId === teamId) {
      total += getPointsInChunk(activity, chunk)
    }
  }
  return total
}

export function capacityStatus(assigned: number, capacity: number): CapacityStatus {
  if (capacity <= 0) return assigned > 0 ? 'red' : 'green'

  const utilisation = assigned / capacity
  if (utilisation > 1) return 'red'
  if (utilisation > AMBER_THRESHOLD) return 'amber'
  return 'green'
}

export interface ChunkUtilisation {
  assigned: number
  capacity: number
  status: CapacityStatus
}

export function teamUtilisationForChunk(roadmap: Roadmap, team: Team, chunk: ChunkIndex): ChunkUtilisation {
  const assigned = assignedPointsForChunk(roadmap, team.id, chunk)
  const capacity = teamCapacityForChunk(team, chunk)
  return { assigned, capacity, status: capacityStatus(assigned, capacity) }
}
