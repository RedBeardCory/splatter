import { createId } from '../ids'
import type { Feature, Roadmap } from '../types'
import { deleteActivity } from './activities'
import { putEntity, removeEntities, requireEntity, requireName } from './collections'

export function addFeature(roadmap: Roadmap, epicId: string, name: string, id: string = createId()): Roadmap {
  requireEntity(roadmap, 'epics', epicId)
  const feature: Feature = { id, epicId, name: requireName(name) }
  return putEntity(roadmap, 'features', feature)
}

export function updateFeature(roadmap: Roadmap, featureId: string, epicId: string, name: string): Roadmap {
  const feature = requireEntity(roadmap, 'features', featureId)
  requireEntity(roadmap, 'epics', epicId)
  return putEntity(roadmap, 'features', { ...feature, epicId, name: requireName(name) })
}

/** Deletes the feature together with its activities. */
export function deleteFeature(roadmap: Roadmap, featureId: string): Roadmap {
  let result = roadmap
  for (const activity of Object.values(roadmap.activities)) {
    if (activity.featureId === featureId) {
      result = deleteActivity(result, activity.id)
    }
  }
  return removeEntities(result, 'features', [featureId])
}
