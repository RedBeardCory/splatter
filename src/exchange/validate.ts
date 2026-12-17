import type { Roadmap } from '../domain/types'
import type { RoadmapDocument } from '../document/roadmapDocument'
import { ImportError } from './exportFormat'

/*
 * Checks that imported data has the shape the app expects, so a broken or
 * hand-edited file is rejected with a clear message instead of crashing the app later.
 */

type UnknownRecord = Record<string, unknown>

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

/** Checks every entity in a collection, and that each is stored under its own id. */
function requireCollection(value: unknown, path: string, checkEntity: (entity: UnknownRecord, path: string) => void) {
  const collection = requireRecord(value, path)
  for (const [id, entityValue] of Object.entries(collection)) {
    const entityPath = `${path}.${id}`
    const entity = requireRecord(entityValue, entityPath)
    if (entity.id !== id) fail(`${entityPath}.id`, `"${id}"`)
    checkEntity(entity, entityPath)
  }
}

function validateRoadmap(value: unknown, path: string) {
  const roadmap = requireRecord(value, path)

  const settings = requireRecord(roadmap.settings, `${path}.settings`)
  requireString(settings, 'name', `${path}.settings`)
  if (settings.sprintLength !== 'weekly' && settings.sprintLength !== 'fortnightly') {
    fail(`${path}.settings.sprintLength`, '"weekly" or "fortnightly"')
  }
  const startMonth = requireRecord(settings.startMonth, `${path}.settings.startMonth`)
  requireNumber(startMonth, 'year', `${path}.settings.startMonth`)
  requireNumber(startMonth, 'month', `${path}.settings.startMonth`)

  requireCollection(roadmap.teams, `${path}.teams`, (team, teamPath) => {
    requireString(team, 'name', teamPath)
    requireNumber(team, 'defaultCapacity', teamPath)
    const overrides = requireRecord(team.capacityOverrides, `${teamPath}.capacityOverrides`)
    requireNumberArray(Object.values(overrides), `${teamPath}.capacityOverrides`)
  })
  requireCollection(roadmap.epics, `${path}.epics`, (epic, epicPath) => {
    requireString(epic, 'name', epicPath)
    if (typeof epic.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(epic.color)) fail(`${epicPath}.color`, 'a colour like #336699')
  })
  requireCollection(roadmap.features, `${path}.features`, (feature, featurePath) => {
    requireString(feature, 'name', featurePath)
    requireString(feature, 'epicId', featurePath)
  })
  requireCollection(roadmap.activities, `${path}.activities`, (activity, activityPath) => {
    for (const field of ['name', 'teamId']) requireString(activity, field, activityPath)
    if (activity.featureId !== null) requireString(activity, 'featureId', activityPath)
    for (const field of ['startChunk', 'chunkSpan', 'totalPoints']) requireNumber(activity, field, activityPath)
    if (activity.manualAllocation !== null) requireNumberArray(activity.manualAllocation, `${activityPath}.manualAllocation`)
  })
  requireCollection(roadmap.dependencies, `${path}.dependencies`, (dependency, dependencyPath) => {
    requireString(dependency, 'predecessorId', dependencyPath)
    requireString(dependency, 'successorId', dependencyPath)
  })
  requireCollection(roadmap.milestones, `${path}.milestones`, (milestone, milestonePath) => {
    requireString(milestone, 'label', milestonePath)
    if (typeof milestone.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(milestone.date)) {
      fail(`${milestonePath}.date`, 'a date like 2027-03-31')
    }
  })
}

function validateHistory(value: unknown, path: string) {
  const history = requireRecord(value, path)
  if (!Array.isArray(history.entries)) fail(`${path}.entries`, 'a list')
  history.entries.forEach((entryValue: unknown, index: number) => {
    const entryPath = `${path}.entries[${index}]`
    const entry = requireRecord(entryValue, entryPath)
    for (const field of ['id', 'kind', 'timestamp', 'author', 'description']) requireString(entry, field, entryPath)
    if (!Array.isArray(entry.changes)) fail(`${entryPath}.changes`, 'a list')
  })
  for (const stack of ['undoStack', 'redoStack']) {
    const ids = history[stack]
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) fail(`${path}.${stack}`, 'a list of ids')
  }
}

export function validateDocument(value: unknown): RoadmapDocument {
  const document = requireRecord(value, 'document')
  for (const field of ['id', 'createdAt', 'updatedAt', 'activeBranchId']) requireString(document, field, 'document')
  requireNumber(document, 'schemaVersion', 'document')

  const branches = requireRecord(document.branches, 'document.branches')
  if (!isRecord(branches.main)) fail('document.branches.main', 'the main branch')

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
