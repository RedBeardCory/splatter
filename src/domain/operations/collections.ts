import type { CollectionName, Roadmap } from '../types'

/** Thrown when an operation would break a rule of the roadmap. The message is shown to the user. */
export class DomainError extends Error {}

type EntityOf<C extends CollectionName> = Roadmap[C][string]

export function putEntity<C extends CollectionName>(roadmap: Roadmap, collection: C, entity: EntityOf<C>): Roadmap {
  return { ...roadmap, [collection]: { ...roadmap[collection], [entity.id]: entity } }
}

export function removeEntities(roadmap: Roadmap, collection: CollectionName, ids: string[]): Roadmap {
  const remaining = { ...roadmap[collection] }
  for (const id of ids) {
    delete remaining[id]
  }
  return { ...roadmap, [collection]: remaining }
}

export function requireEntity<C extends CollectionName>(roadmap: Roadmap, collection: C, id: string): EntityOf<C> {
  const entity = roadmap[collection][id] as EntityOf<C> | undefined
  if (!entity) throw new DomainError(`Could not find item ${id} in ${collection}`)
  return entity
}

export function requireName(name: string): string {
  const trimmed = name.trim()
  if (trimmed === '') throw new DomainError('A name is required')
  return trimmed
}

export function toWholeNumber(value: number, minimum: number): number {
  if (!Number.isFinite(value)) return minimum
  return Math.max(minimum, Math.round(value))
}
