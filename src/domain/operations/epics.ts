import { createId } from '../ids'
import type { Epic, Roadmap } from '../types'
import { putEntity, removeEntities, requireEntity, requireName } from './collections'
import { deleteFeature } from './features'

export function addEpic(roadmap: Roadmap, name: string, color: string, id: string = createId()): Roadmap {
  const epic: Epic = { id, name: requireName(name), color }
  return putEntity(roadmap, 'epics', epic)
}

export function updateEpic(roadmap: Roadmap, epicId: string, name: string, color: string): Roadmap {
  const epic = requireEntity(roadmap, 'epics', epicId)
  return putEntity(roadmap, 'epics', { ...epic, name: requireName(name), color })
}

/** Deletes the epic together with its features and their activities. */
export function deleteEpic(roadmap: Roadmap, epicId: string): Roadmap {
  let result = roadmap
  for (const feature of Object.values(roadmap.features)) {
    if (feature.epicId === epicId) {
      result = deleteFeature(result, feature.id)
    }
  }
  return removeEntities(result, 'epics', [epicId])
}
