import { getLastChunk } from './allocation'
import type { Dependency, Roadmap } from './types'

/**
 * A dependency is broken when the successor starts in or before
 * the last chunk of its predecessor.
 */
export function isDependencyBroken(roadmap: Roadmap, dependency: Dependency): boolean {
  const predecessor = roadmap.activities[dependency.predecessorId]
  const successor = roadmap.activities[dependency.successorId]
  if (!predecessor || !successor) return false

  return successor.startChunk <= getLastChunk(predecessor)
}

export function findBrokenDependencies(roadmap: Roadmap): Dependency[] {
  return Object.values(roadmap.dependencies).filter((dependency) => isDependencyBroken(roadmap, dependency))
}

/** Ids of activities that start too early for at least one of their predecessors. */
export function findActivitiesWithWarnings(roadmap: Roadmap): Set<string> {
  return new Set(findBrokenDependencies(roadmap).map((dependency) => dependency.successorId))
}

/**
 * Would adding "predecessor -> successor" create a loop?
 * True when the predecessor already (directly or indirectly) depends on the successor.
 */
export function wouldCreateCycle(roadmap: Roadmap, predecessorId: string, successorId: string): boolean {
  if (predecessorId === successorId) return true

  const visited = new Set<string>()
  const toVisit = [successorId]

  while (toVisit.length > 0) {
    const current = toVisit.pop()!
    if (current === predecessorId) return true
    if (visited.has(current)) continue
    visited.add(current)

    for (const dependency of Object.values(roadmap.dependencies)) {
      if (dependency.predecessorId === current) {
        toVisit.push(dependency.successorId)
      }
    }
  }
  return false
}
