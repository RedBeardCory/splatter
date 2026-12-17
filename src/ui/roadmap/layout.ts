import { getLastChunk } from '../../domain/allocation'
import { dateToChunkPosition } from '../../domain/timelineScale'
import type { Activity, Epic, Feature, Roadmap, Team } from '../../domain/types'
import type { Grouping } from '../../persistence/preferences'

export const CHUNK_WIDTH = 88
export const ROW_HEIGHT = 36
export const LABEL_WIDTH = 280
/** Empty chunks always shown after the last one in use, so there is room to plan ahead. */
export const SPARE_CHUNKS = 12

/** Bar colour for activities that are not under an epic. */
export const UNGROUPED_COLOR = '#64748b'
/** Collapse id of the section that holds activities without a feature. */
export const UNGROUPED_ID = 'ungrouped'

export type GridRow =
  | { kind: 'epic'; epic: Epic }
  | { kind: 'feature'; feature: Feature; epic: Epic }
  | { kind: 'activity'; activity: Activity; epic: Epic | null; feature: Feature | null; groupedBy: Grouping }
  | { kind: 'ungrouped' }
  | { kind: 'team'; team: Team }

export function rowId(row: GridRow): string {
  switch (row.kind) {
    case 'epic':
      return row.epic.id
    case 'feature':
      return row.feature.id
    case 'activity':
      return row.activity.id
    case 'ungrouped':
      return UNGROUPED_ID
    case 'team':
      return row.team.id
  }
}

export interface RowCategory {
  epicId: string | null
  featureId: string | null
  teamId: string | null
}

/** The epic, feature and team a new activity drawn on this row should start out with. */
export function rowCategory(row: GridRow | undefined, roadmap: Roadmap): RowCategory {
  const none: RowCategory = { epicId: null, featureId: null, teamId: null }
  if (!row || row.kind === 'ungrouped') return none
  if (row.kind === 'team') return { ...none, teamId: row.team.id }
  if (row.kind === 'epic') return { ...none, epicId: row.epic.id }
  if (row.kind === 'feature') return { ...none, epicId: row.epic.id, featureId: row.feature.id }
  const featureId = row.activity.featureId
  const feature = featureId ? roadmap.features[featureId] : undefined
  return { epicId: feature?.epicId ?? null, featureId: feature?.id ?? null, teamId: row.activity.teamId }
}

function byStartThenName(a: Activity, b: Activity): number {
  return a.startChunk - b.startChunk || a.name.localeCompare(b.name)
}

/** The activity's row, with the epic and feature it sits under (if any) looked up for display. */
function activityRow(roadmap: Roadmap, activity: Activity, groupedBy: Grouping): GridRow {
  const feature = activity.featureId ? (roadmap.features[activity.featureId] ?? null) : null
  const epic = feature ? (roadmap.epics[feature.epicId] ?? null) : null
  return { kind: 'activity', activity, epic, feature, groupedBy }
}

/**
 * One section per team, holding that team's activities in start order.
 * Teams without activities are still listed, so work can be drawn in for them.
 * The team filter shows just that team's section.
 */
export function buildTeamRows(roadmap: Roadmap, collapsedIds: Set<string>, teamFilter: string | null): GridRow[] {
  const rows: GridRow[] = []
  for (const team of Object.values(roadmap.teams)) {
    if (teamFilter !== null && team.id !== teamFilter) continue
    rows.push({ kind: 'team', team })
    if (collapsedIds.has(team.id)) continue

    const activities = Object.values(roadmap.activities)
      .filter((activity) => activity.teamId === team.id)
      .sort(byStartThenName)
    for (const activity of activities) rows.push(activityRow(roadmap, activity, 'team'))
  }
  return rows
}

/**
 * Flattens the epic > feature > activity tree into the rows shown on the grid.
 * Activities without a feature come last, in an "Ungrouped" section.
 * Collapsed epics, features and sections hide their children. The team filter only hides activities.
 */
export function buildRows(roadmap: Roadmap, collapsedIds: Set<string>, teamFilter: string | null): GridRow[] {
  const rows: GridRow[] = []
  const visibleActivities = (featureId: string | null) =>
    Object.values(roadmap.activities)
      .filter((activity) => activity.featureId === featureId)
      .filter((activity) => teamFilter === null || activity.teamId === teamFilter)
      .sort(byStartThenName)

  for (const epic of Object.values(roadmap.epics)) {
    rows.push({ kind: 'epic', epic })
    if (collapsedIds.has(epic.id)) continue

    const features = Object.values(roadmap.features).filter((feature) => feature.epicId === epic.id)
    for (const feature of features) {
      rows.push({ kind: 'feature', feature, epic })
      if (collapsedIds.has(feature.id)) continue

      for (const activity of visibleActivities(feature.id)) {
        rows.push(activityRow(roadmap, activity, 'epic'))
      }
    }
  }

  const ungrouped = visibleActivities(null)
  if (ungrouped.length > 0) {
    rows.push({ kind: 'ungrouped' })
    if (!collapsedIds.has(UNGROUPED_ID)) {
      for (const activity of ungrouped) rows.push(activityRow(roadmap, activity, 'epic'))
    }
  }
  return rows
}

/** The furthest chunk that holds any data, or -1 for an empty roadmap. */
export function lastUsedChunk(roadmap: Roadmap): number {
  let last = -1
  for (const activity of Object.values(roadmap.activities)) {
    last = Math.max(last, getLastChunk(activity))
  }
  for (const team of Object.values(roadmap.teams)) {
    for (const chunk of Object.keys(team.capacityOverrides)) {
      last = Math.max(last, Number(chunk))
    }
  }
  for (const milestone of Object.values(roadmap.milestones)) {
    const position = dateToChunkPosition(milestone.date, roadmap.settings.startMonth, roadmap.settings.sprintLength)
    last = Math.max(last, Math.floor(position))
  }
  return last
}

/** A background that draws a faint vertical line at the start of every chunk. */
export const CHUNK_GRID_BACKGROUND = {
  backgroundImage: 'linear-gradient(to right, #e2e8f0 1px, transparent 1px)',
  backgroundSize: `${CHUNK_WIDTH}px 100%`,
}
