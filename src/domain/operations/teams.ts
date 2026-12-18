import { createId } from '../ids'
import { isChunkIndex } from '../limits'
import type { ChunkIndex, Roadmap, Team } from '../types'
import { DomainError, putEntity, removeEntities, requireEntity, requireName } from './collections'

export function addTeam(roadmap: Roadmap, name: string, defaultCapacity: number): Roadmap {
  const team: Team = {
    id: createId(),
    name: requireName(name),
    defaultCapacity: Math.max(0, defaultCapacity),
    capacityOverrides: {},
  }
  return putEntity(roadmap, 'teams', team)
}

export function updateTeam(roadmap: Roadmap, teamId: string, name: string, defaultCapacity: number): Roadmap {
  const team = requireEntity(roadmap, 'teams', teamId)
  return putEntity(roadmap, 'teams', { ...team, name: requireName(name), defaultCapacity: Math.max(0, defaultCapacity) })
}

/** Sets capacity for one chunk. Passing null removes the override so the default applies again. */
export function setCapacityOverride(roadmap: Roadmap, teamId: string, chunk: ChunkIndex, capacity: number | null): Roadmap {
  const team = requireEntity(roadmap, 'teams', teamId)
  if (!isChunkIndex(chunk)) throw new DomainError('That sprint is outside the roadmap')
  const capacityOverrides = { ...team.capacityOverrides }

  if (capacity === null || capacity === team.defaultCapacity) {
    delete capacityOverrides[chunk]
  } else {
    capacityOverrides[chunk] = Math.max(0, capacity)
  }
  return putEntity(roadmap, 'teams', { ...team, capacityOverrides })
}

export function deleteTeam(roadmap: Roadmap, teamId: string): Roadmap {
  const hasActivities = Object.values(roadmap.activities).some((activity) => activity.teamId === teamId)
  if (hasActivities) {
    throw new DomainError('Move or delete the activities assigned to this team before deleting it')
  }
  return removeEntities(roadmap, 'teams', [teamId])
}
