import { wouldCreateCycle } from '../dependencyRules'
import { createId } from '../ids'
import type { Dependency, Roadmap } from '../types'
import { DomainError, putEntity, removeEntities, requireEntity } from './collections'

export function addDependency(roadmap: Roadmap, predecessorId: string, successorId: string): Roadmap {
  requireEntity(roadmap, 'activities', predecessorId)
  requireEntity(roadmap, 'activities', successorId)

  const alreadyExists = Object.values(roadmap.dependencies).some(
    (dependency) => dependency.predecessorId === predecessorId && dependency.successorId === successorId,
  )
  if (alreadyExists) throw new DomainError('That dependency already exists')
  if (wouldCreateCycle(roadmap, predecessorId, successorId)) {
    throw new DomainError('That dependency would create a loop')
  }

  const dependency: Dependency = { id: createId(), predecessorId, successorId }
  return putEntity(roadmap, 'dependencies', dependency)
}

export function deleteDependency(roadmap: Roadmap, dependencyId: string): Roadmap {
  return removeEntities(roadmap, 'dependencies', [dependencyId])
}
