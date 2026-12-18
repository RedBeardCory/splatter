import { CURRENT_SCHEMA_VERSION, type RoadmapDocument } from '../document/roadmapDocument'
import { ImportError } from '../exchange/exportFormat'
import { migrateToCurrent } from '../exchange/migrations'
import { validateDocument } from '../exchange/validate'
import type { RoadmapSummary } from './RoadmapRepository'
import { summarise } from './summaries'

/** Thrown when a stored roadmap cannot be opened. The message is shown to the user. */
export class DamagedRoadmapError extends Error {}

/**
 * Upgrades and checks a document read from storage. Storage is not trusted any more than an
 * imported file: it may be from an older version of the app, or have been changed outside it.
 */
export function readStoredDocument(value: unknown): RoadmapDocument {
  try {
    const schemaVersion = (value as { schemaVersion?: unknown } | null)?.schemaVersion
    if (typeof schemaVersion !== 'number') throw new ImportError('The roadmap has no schema version.')
    const document = validateDocument(migrateToCurrent(value, schemaVersion))
    return { ...document, schemaVersion: CURRENT_SCHEMA_VERSION }
  } catch (error) {
    if (!(error instanceof ImportError)) throw error
    throw new DamagedRoadmapError(error.message.replace('The file is not', 'The saved roadmap is not'))
  }
}

/**
 * The home screen's entry for a stored document. A damaged one is still listed so it can be deleted.
 * Returns null for something with no usable id, which the app could not have written.
 */
export function summariseStored(value: unknown): RoadmapSummary | null {
  try {
    return summarise(readStoredDocument(value))
  } catch (error) {
    if (!(error instanceof DamagedRoadmapError)) throw error
    const id = (value as { id?: unknown } | null)?.id
    if (typeof id !== 'string') return null
    return { id, name: 'Damaged roadmap', updatedAt: '', branchCount: 0, damaged: true }
  }
}
