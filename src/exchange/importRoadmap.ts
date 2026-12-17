import { CURRENT_SCHEMA_VERSION, type RoadmapDocument } from '../document/roadmapDocument'
import { EXPORT_FORMAT, ImportError } from './exportFormat'
import { migrateToCurrent } from './migrations'
import { validateDocument } from './validate'

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new ImportError('The file is not valid JSON.')
  }
}

/**
 * Reads an exported roadmap file. The roadmap gets a new id so importing never overwrites
 * an existing roadmap, even when the same file is imported twice.
 */
export function importFromJson(text: string, newId: string): RoadmapDocument {
  const parsed = parseJson(text)
  if (typeof parsed !== 'object' || parsed === null || (parsed as { format?: unknown }).format !== EXPORT_FORMAT) {
    throw new ImportError('This is not a Splatter roadmap file.')
  }

  const { schemaVersion, document } = parsed as { schemaVersion?: unknown; document?: unknown }
  if (typeof schemaVersion !== 'number') throw new ImportError('The file has no schema version.')

  const migrated = migrateToCurrent(document, schemaVersion)
  const valid = validateDocument(migrated)
  return { ...valid, id: newId, schemaVersion: CURRENT_SCHEMA_VERSION, activeBranchId: 'main' }
}
