import { CURRENT_SCHEMA_VERSION, type RoadmapDocument } from '../document/roadmapDocument'
import { ImportError } from '../exchange/exportFormat'
import { migrateToCurrent } from '../exchange/migrations'
import { validateDocument } from '../exchange/validate'
import type { RoadmapSummary } from './RoadmapRepository'
import { summarise } from './summaries'

/** Thrown when a stored roadmap cannot be opened. The message is shown to the user. */
export class DamagedRoadmapError extends Error {}

/**
 * Thrown for a roadmap saved by a newer version of the app, which this one cannot read. That
 * happens when the app is opened from an old cached copy (it works offline) after another tab or
 * window updated it. The roadmap is fine: reloading to the new version opens it.
 */
export class NewerVersionRoadmapError extends DamagedRoadmapError {
  constructor() {
    super('This roadmap was saved by a newer version of Splatter. Reload the app to update it.')
  }
}

function storedSchemaVersion(value: unknown): unknown {
  return (value as { schemaVersion?: unknown } | null)?.schemaVersion
}

function isFromNewerVersion(value: unknown): boolean {
  const schemaVersion = storedSchemaVersion(value)
  return typeof schemaVersion === 'number' && schemaVersion > CURRENT_SCHEMA_VERSION
}

/**
 * Upgrades and checks a document read from storage. Storage is not trusted any more than an
 * imported file: it may be from an older version of the app, or have been changed outside it.
 */
export function readStoredDocument(value: unknown): RoadmapDocument {
  if (isFromNewerVersion(value)) throw new NewerVersionRoadmapError()
  try {
    const schemaVersion = storedSchemaVersion(value)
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
    // Its name is not read: a newer version may keep it somewhere else.
    if (error instanceof NewerVersionRoadmapError) {
      return { id, name: 'Roadmap from a newer version', updatedAt: '', branchCount: 0, damaged: true, newerVersion: true }
    }
    return { id, name: 'Damaged roadmap', updatedAt: '', branchCount: 0, damaged: true }
  }
}
