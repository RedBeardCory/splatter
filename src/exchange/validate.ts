import { isHexColor } from '../domain/activityColors'
import { MAX_ORDER } from '../domain/activityOrder'
import { findOrphans } from '../domain/integrity'
import { fitsTimeline, isChunkIndex, MAX_CHUNKS, MAX_YEAR, MIN_YEAR } from '../domain/limits'
import { COLLECTION_NAMES, type CollectionName, type Roadmap } from '../domain/types'
import type { RoadmapDocument } from '../document/roadmapDocument'
import { SETTINGS_ID } from '../history/changes'
import { isReservedKey } from '../shared/ownKeys'
import { BrokenReferenceError, ImportError } from './exportFormat'

/*
 * Checks that a roadmap has the shape the app expects, so broken or hand-edited data is rejected
 * with a clear message instead of crashing the app later. Used for imported files, for documents
 * read from storage, and for everything received from the other side of a live session.
 */

type UnknownRecord = Record<string, unknown>
type EntityCheck = (entity: UnknownRecord, path: string) => void

const HISTORY_ENTRY_KINDS = new Set(['edit', 'undo', 'redo', 'merge'])

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function fail(path: string, expected: string): never {
  throw new ImportError(`The file is not a valid roadmap: ${path} should be ${expected}.`)
}

function requireRecord(value: unknown, path: string): UnknownRecord {
  if (!isRecord(value)) fail(path, 'an object')
  return value
}

function requireString(record: UnknownRecord, field: string, path: string) {
  if (typeof record[field] !== 'string') fail(`${path}.${field}`, 'text')
}

function requireNumber(record: UnknownRecord, field: string, path: string) {
  const value = record[field]
  if (typeof value !== 'number' || !Number.isFinite(value)) fail(`${path}.${field}`, 'a number')
}

function requireNumberArray(value: unknown, path: string) {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'number' && Number.isFinite(item))) {
    fail(path, 'a list of numbers')
  }
}

function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

function requireWholeNumber(record: UnknownRecord, field: string, path: string) {
  if (!isWholeNumber(record[field])) fail(`${path}.${field}`, 'a whole number of 0 or more')
}

function requireNonNegative(record: UnknownRecord, field: string, path: string) {
  requireNumber(record, field, path)
  if ((record[field] as number) < 0) fail(`${path}.${field}`, '0 or more')
}

function requireIntegerBetween(record: UnknownRecord, field: string, path: string, min: number, max: number) {
  const value = record[field]
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    fail(`${path}.${field}`, `a whole number from ${min} to ${max}`)
  }
}

/**
 * A record keyed by id. Its prototype must be the ordinary one: checks below only look at its own
 * entries, so anything inherited would be used by the app without ever being checked.
 */
function requireKeyedRecord(value: unknown, path: string): UnknownRecord {
  const record = requireRecord(value, path)
  if (Object.getPrototypeOf(record) !== Object.prototype) fail(path, 'a plain object')
  for (const id of Object.keys(record)) {
    if (isReservedKey(id)) fail(`${path}.${id}`, 'stored under a different id')
  }
  return record
}

function checkSettings(settings: UnknownRecord, path: string) {
  requireString(settings, 'name', path)
  if (settings.sprintLength !== 'weekly' && settings.sprintLength !== 'fortnightly') {
    fail(`${path}.sprintLength`, '"weekly" or "fortnightly"')
  }
  const startMonth = requireRecord(settings.startMonth, `${path}.startMonth`)
  requireIntegerBetween(startMonth, 'year', `${path}.startMonth`, MIN_YEAR, MAX_YEAR)
  requireIntegerBetween(startMonth, 'month', `${path}.startMonth`, 1, 12)
}

/** The checks for one entity of each collection. The entity's id is checked by the caller. */
const ENTITY_CHECKS: Record<CollectionName, EntityCheck> = {
  teams(team, path) {
    requireString(team, 'name', path)
    requireNonNegative(team, 'defaultCapacity', path)
    const overridesPath = `${path}.capacityOverrides`
    const overrides = requireKeyedRecord(team.capacityOverrides, overridesPath)
    for (const chunk of Object.keys(overrides)) {
      if (!/^\d+$/.test(chunk) || !isChunkIndex(Number(chunk))) fail(`${overridesPath}.${chunk}`, `a sprint below ${MAX_CHUNKS}`)
      requireNonNegative(overrides, chunk, overridesPath)
    }
  },
  epics(epic, path) {
    requireString(epic, 'name', path)
    if (!isHexColor(epic.color)) fail(`${path}.color`, 'a colour like #336699')
  },
  features(feature, path) {
    requireString(feature, 'name', path)
    requireString(feature, 'epicId', path)
  },
  activities(activity, path) {
    for (const field of ['name', 'teamId']) requireString(activity, field, path)
    if (activity.featureId !== null) requireString(activity, 'featureId', path)
    for (const field of ['startChunk', 'chunkSpan', 'totalPoints']) requireWholeNumber(activity, field, path)
    if (!isHexColor(activity.color)) fail(`${path}.color`, 'a colour like #336699')
    if (activity.order !== undefined) {
      requireNumber(activity, 'order', path)
      if (Math.abs(activity.order as number) > MAX_ORDER) fail(`${path}.order`, `a number between -${MAX_ORDER} and ${MAX_ORDER}`)
    }
    if (!fitsTimeline(activity.startChunk as number, activity.chunkSpan as number)) {
      fail(`${path}.chunkSpan`, `at least 1, ending before sprint ${MAX_CHUNKS}`)
    }
    if (activity.manualAllocation !== null) {
      const allocationPath = `${path}.manualAllocation`
      requireNumberArray(activity.manualAllocation, allocationPath)
      const allocation = activity.manualAllocation as number[]
      if (allocation.length !== activity.chunkSpan) fail(allocationPath, 'one number for each sprint of the activity')
      if (!allocation.every(isWholeNumber)) fail(allocationPath, 'whole numbers of 0 or more')
    }
  },
  dependencies(dependency, path) {
    requireString(dependency, 'predecessorId', path)
    requireString(dependency, 'successorId', path)
  },
  milestones(milestone, path) {
    requireString(milestone, 'label', path)
    if (typeof milestone.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(milestone.date)) {
      fail(`${path}.date`, 'a date like 2027-03-31')
    }
  },
}

/** One entity of a collection, stored under its own id. */
function checkEntity(collection: CollectionName, id: string, value: unknown, path: string) {
  const entity = requireRecord(value, path)
  if (entity.id !== id) fail(`${path}.id`, `"${id}"`)
  ENTITY_CHECKS[collection](entity, path)
}

function validateRoadmap(value: unknown, path: string) {
  const roadmap = requireRecord(value, path)
  checkSettings(requireRecord(roadmap.settings, `${path}.settings`), `${path}.settings`)

  for (const collection of COLLECTION_NAMES) {
    const entities = requireKeyedRecord(roadmap[collection], `${path}.${collection}`)
    for (const [id, entity] of Object.entries(entities)) {
      checkEntity(collection, id, entity, `${path}.${collection}.${id}`)
    }
  }

  // Every feature, activity and dependency must point at items that exist.
  const [orphan] = findOrphans(roadmap as unknown as Roadmap)
  if (orphan) {
    throw new BrokenReferenceError(
      `The file is not a valid roadmap: ${path}.${orphan.collection}.${orphan.id} refers to an item that does not exist.`,
    )
  }
}

/**
 * One change in a history entry. Undo and redo apply these again later, so they must be as
 * valid as the roadmap itself: the same safe ids, and entity values that pass the same checks.
 */
function checkChange(value: unknown, path: string) {
  const change = requireRecord(value, path)
  const { collection, id } = change
  if (collection !== 'settings' && !COLLECTION_NAMES.includes(collection as CollectionName)) {
    fail(`${path}.collection`, 'settings or one of the roadmap collections')
  }
  if (typeof id !== 'string' || isReservedKey(id)) fail(`${path}.id`, 'an item id')
  // Settings are a single entity, so they always use the settings id, and nothing else may.
  if ((collection === 'settings') !== (id === SETTINGS_ID)) fail(`${path}.id`, `"${SETTINGS_ID}" only for settings`)

  for (const side of ['before', 'after']) {
    const entity = change[side]
    if (entity === null) continue
    const sidePath = `${path}.${side}`
    if (collection === 'settings') checkSettings(requireRecord(entity, sidePath), sidePath)
    else checkEntity(collection as CollectionName, id, entity, sidePath)
  }
}

/** Checks the changes of a history entry, e.g. an edit proposed by a guest in a live session. */
export function validateChanges(value: unknown, path = 'changes') {
  if (!Array.isArray(value)) fail(path, 'a list')
  value.forEach((change, index) => checkChange(change, `${path}[${index}]`))
}

function validateHistory(value: unknown, path: string) {
  const history = requireRecord(value, path)
  if (!Array.isArray(history.entries)) fail(`${path}.entries`, 'a list')

  const entryIds = new Set<string>()
  history.entries.forEach((entryValue: unknown, index: number) => {
    const entryPath = `${path}.entries[${index}]`
    const entry = requireRecord(entryValue, entryPath)
    for (const field of ['id', 'kind', 'timestamp', 'author', 'description']) requireString(entry, field, entryPath)
    if (!HISTORY_ENTRY_KINDS.has(entry.kind as string)) fail(`${entryPath}.kind`, 'edit, undo, redo or merge')
    validateChanges(entry.changes, `${entryPath}.changes`)
    entryIds.add(entry.id as string)
  })

  // Undo and redo look entries up by these ids, and fail if one is missing.
  for (const stack of ['undoStack', 'redoStack']) {
    const ids = history[stack]
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string' && entryIds.has(id))) {
      fail(`${path}.${stack}`, 'a list of ids of its entries')
    }
  }
}

export function validateDocument(value: unknown): RoadmapDocument {
  const document = requireRecord(value, 'document')
  for (const field of ['id', 'createdAt', 'updatedAt', 'activeBranchId']) requireString(document, field, 'document')
  requireNumber(document, 'schemaVersion', 'document')

  const branches = requireKeyedRecord(document.branches, 'document.branches')
  if (!isRecord(branches.main)) fail('document.branches.main', 'the main branch')
  if (!Object.hasOwn(branches, document.activeBranchId as string)) fail('document.activeBranchId', 'the id of one of its branches')

  for (const [id, branchValue] of Object.entries(branches)) {
    const path = `document.branches.${id}`
    const branch = requireRecord(branchValue, path)
    if (branch.id !== id) fail(`${path}.id`, `"${id}"`)
    requireString(branch, 'name', path)
    validateRoadmap(branch.roadmap, `${path}.roadmap`)
    if (branch.forkedFromMain !== null) validateRoadmap(branch.forkedFromMain, `${path}.forkedFromMain`)
    validateHistory(branch.history, `${path}.history`)
  }

  return value as RoadmapDocument
}

/** Checks a single roadmap, e.g. one changed by an edit received from a peer. */
export function validateRoadmapData(value: unknown): Roadmap {
  validateRoadmap(value, 'roadmap')
  return value as Roadmap
}
