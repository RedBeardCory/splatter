import type { ChangeTarget, EntityValue } from '../history/changes'

const COLLECTION_LABELS: Record<ChangeTarget, string> = {
  settings: 'Roadmap settings',
  teams: 'Team',
  epics: 'Epic',
  features: 'Feature',
  activities: 'Activity',
  dependencies: 'Dependency',
  milestones: 'Milestone',
}

/** A short human-readable name for an item, e.g. 'Activity "Build API"'. */
export function describeItem(collection: ChangeTarget, ...versions: (EntityValue | null)[]): string {
  const label = COLLECTION_LABELS[collection]
  const version = versions.find((value) => value !== null)
  if (version && 'name' in version) return `${label} "${version.name}"`
  if (version && 'label' in version) return `${label} "${version.label}"`
  return label
}

export interface FieldDifference {
  field: string
  mainValue: string
  branchValue: string
}

function formatValue(value: unknown): string {
  if (value === undefined) return '—'
  const text = typeof value === 'string' ? value : JSON.stringify(value)
  return text.length > 40 ? `${text.slice(0, 40)}…` : text
}

/** The fields that differ between two versions of an item. */
export function fieldDifferences(main: EntityValue | null, branch: EntityValue | null): FieldDifference[] {
  if (main === null || branch === null) return []

  const mainRecord = main as unknown as Record<string, unknown>
  const branchRecord = branch as unknown as Record<string, unknown>
  const fields = new Set([...Object.keys(mainRecord), ...Object.keys(branchRecord)])

  return [...fields]
    .filter((field) => JSON.stringify(mainRecord[field]) !== JSON.stringify(branchRecord[field]))
    .map((field) => ({ field, mainValue: formatValue(mainRecord[field]), branchValue: formatValue(branchRecord[field]) }))
}
