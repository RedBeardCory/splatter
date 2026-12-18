import { activityColorFromId } from '../domain/activityColors'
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
  // Version 3 stores a colour on every activity.
  2: addActivityColors,
}

type UnknownRecord = Record<string, unknown>

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** The activity with the colour picked from its id, which is the colour it was already shown in. */
function withColor(activity: unknown, id: unknown): unknown {
  if (!isRecord(activity) || typeof id !== 'string' || 'color' in activity) return activity
  return { ...activity, color: activityColorFromId(id) }
}

function colorRoadmap(roadmap: unknown): unknown {
  if (!isRecord(roadmap) || !isRecord(roadmap.activities)) return roadmap
  const activities = Object.fromEntries(Object.entries(roadmap.activities).map(([id, activity]) => [id, withColor(activity, id)]))
  return { ...roadmap, activities }
}

function colorChange(change: unknown): unknown {
  if (!isRecord(change) || change.collection !== 'activities') return change
  return { ...change, before: withColor(change.before, change.id), after: withColor(change.after, change.id) }
}

function colorHistory(history: unknown): unknown {
  if (!isRecord(history) || !Array.isArray(history.entries)) return history
  const entries = history.entries.map((entry) =>
    isRecord(entry) && Array.isArray(entry.changes) ? { ...entry, changes: entry.changes.map(colorChange) } : entry,
  )
  return { ...history, entries }
}

/**
 * Gives every activity a colour: in each branch's roadmap, in the main roadmap it was forked from,
 * and in its history, which undo, redo and merging replay. An activity gets the same colour in
 * all of them, so they agree. Anything malformed is left alone for validation to report.
 */
function addActivityColors(document: unknown): unknown {
  if (!isRecord(document) || !isRecord(document.branches)) return document
  const branches = Object.fromEntries(
    Object.entries(document.branches).map(([id, branch]) => [
      id,
      isRecord(branch)
        ? {
            ...branch,
            roadmap: colorRoadmap(branch.roadmap),
            forkedFromMain: colorRoadmap(branch.forkedFromMain),
            history: colorHistory(branch.history),
          }
        : branch,
    ]),
  )
  return { ...document, branches }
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
