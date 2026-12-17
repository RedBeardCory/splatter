import { createId } from '../ids'
import type { Roadmap } from '../types'
import { DomainError, requireEntity } from './collections'
import { addEpic } from './epics'
import { addFeature } from './features'

/** Where an activity is grouped: nowhere, under an existing item, or under one created on the spot. */
export type CategoryChoice = { kind: 'none' } | { kind: 'existing'; id: string } | { kind: 'new'; name: string }

export interface ActivityCategory {
  epic: CategoryChoice
  /** Colour for a new epic. Ignored otherwise. */
  newEpicColor: string
  feature: CategoryChoice
}

export const NO_CATEGORY: ActivityCategory = { epic: { kind: 'none' }, newEpicColor: '#6366f1', feature: { kind: 'none' } }

/**
 * Creates any new epic and feature the category asks for and returns the feature an activity belongs in.
 * An activity sits either under a feature or under nothing, so picking an epic means picking a feature too.
 */
export function resolveCategory(roadmap: Roadmap, category: ActivityCategory): { roadmap: Roadmap; featureId: string | null } {
  const { epic, feature } = category
  if (epic.kind === 'none') {
    if (feature.kind !== 'none') throw new DomainError('Choose an epic for the feature')
    return { roadmap, featureId: null }
  }
  if (feature.kind === 'none') throw new DomainError('Choose a feature in the epic, or set the epic to "None"')

  let result = roadmap
  let epicId: string
  if (epic.kind === 'new') {
    epicId = createId()
    result = addEpic(result, epic.name, category.newEpicColor, epicId)
  } else {
    epicId = requireEntity(result, 'epics', epic.id).id
  }

  if (feature.kind === 'existing') {
    const existing = requireEntity(result, 'features', feature.id)
    if (existing.epicId !== epicId) throw new DomainError('That feature belongs to a different epic')
    return { roadmap: result, featureId: existing.id }
  }
  const featureId = createId()
  return { roadmap: addFeature(result, epicId, feature.name, featureId), featureId }
}
