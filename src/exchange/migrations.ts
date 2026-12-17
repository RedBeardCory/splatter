import { CURRENT_SCHEMA_VERSION } from '../document/roadmapDocument'
import { ImportError } from './exportFormat'

/**
 * Upgrades a document from one schema version to the next.
 * When the document shape changes: bump CURRENT_SCHEMA_VERSION and add an entry here,
 * e.g. `1: (document) => ({ ...document, newField: defaultValue })` to go from version 1 to 2.
 */
const MIGRATIONS: Record<number, (document: unknown) => unknown> = {
  // Version 2 lets an activity have no feature (featureId: null). Version 1 files are already valid.
  1: (document) => document,
}

export function migrateToCurrent(document: unknown, fromVersion: number): unknown {
  if (fromVersion > CURRENT_SCHEMA_VERSION) {
    throw new ImportError('This file was made by a newer version of Splatter. Please update the app.')
  }

  let migrated = document
  for (let version = fromVersion; version < CURRENT_SCHEMA_VERSION; version++) {
    const migrate = MIGRATIONS[version]
    if (!migrate) throw new ImportError(`Files with schema version ${version} are not supported.`)
    migrated = migrate(migrated)
  }
  return migrated
}
