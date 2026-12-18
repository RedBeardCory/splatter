import { getActivityAllocation, getPointsInChunk } from './allocation'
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

/** A sprint where a team has more points assigned than it can deliver, and the activities that put them there. */
export interface Overallocation {
  teamId: string
  chunk: ChunkIndex
  assigned: number
  capacity: number
  /** The team's activities with points in this sprint, in the order they appear in the roadmap. */
  activityIds: string[]
}

/**
 * Every over-capacity sprint of every team, in team then sprint order. Built in one pass over the
 * activities, since the grid needs it on every render. Activities with no points in a sprint they
 * span do not add to its load, so they are not counted among its conflicting activities.
 */
export function findOverallocations(roadmap: Roadmap): Overallocation[] {
  const loads = new Map<string, Map<ChunkIndex, { assigned: number; activityIds: string[] }>>()
  for (const activity of Object.values(roadmap.activities)) {
    let teamLoads = loads.get(activity.teamId)
    if (!teamLoads) loads.set(activity.teamId, (teamLoads = new Map()))
    getActivityAllocation(activity).forEach((points, index) => {
      if (points <= 0) return
      const chunk = activity.startChunk + index
      const load = teamLoads.get(chunk) ?? { assigned: 0, activityIds: [] }
      load.assigned += points
      load.activityIds.push(activity.id)
      teamLoads.set(chunk, load)
    })
  }

  const overallocations: Overallocation[] = []
  for (const team of Object.values(roadmap.teams)) {
    const teamLoads = loads.get(team.id)
    if (!teamLoads) continue
    for (const chunk of [...teamLoads.keys()].sort((a, b) => a - b)) {
      const { assigned, activityIds } = teamLoads.get(chunk)!
      const capacity = teamCapacityForChunk(team, chunk)
      if (capacityStatus(assigned, capacity) === 'red') overallocations.push({ teamId: team.id, chunk, assigned, capacity, activityIds })
    }
  }
  return overallocations
}
