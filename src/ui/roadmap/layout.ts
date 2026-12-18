import { getLastChunk } from '../../domain/allocation'
import { MAX_CHUNKS } from '../../domain/limits'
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

/**
 * Epic, feature and ungrouped rows carry the team section they sit in when grouped by team
 * (null otherwise), since the same epic can then appear under several teams.
 */
export type GridRow =
  | { kind: 'epic'; epic: Epic; teamId: string | null }
  | { kind: 'feature'; feature: Feature; epic: Epic; teamId: string | null }
  | { kind: 'activity'; activity: Activity; epic: Epic | null; feature: Feature | null; groupedBy: Grouping }
  | { kind: 'ungrouped'; teamId: string | null }
  | { kind: 'team'; team: Team }
  | { kind: 'capacity'; team: Team }

/** Unique across the grid: an epic shown under two teams gets a separate id, and collapses separately, in each. */
export function rowId(row: GridRow): string {
  switch (row.kind) {
    case 'epic':
      return scopedId(row.teamId, row.epic.id)
    case 'feature':
      return scopedId(row.teamId, row.feature.id)
    case 'activity':
      return row.activity.id
    case 'ungrouped':
      return scopedId(row.teamId, UNGROUPED_ID)
    case 'team':
      return row.team.id
    case 'capacity':
      return `${row.team.id}/capacity`
  }
}

function scopedId(teamId: string | null, id: string): string {
  return teamId === null ? id : `${teamId}/${id}`
}

export interface RowCategory {
  epicId: string | null
  featureId: string | null
  teamId: string | null
}

/** The epic, feature and team a new activity drawn on this row should start out with. */
export function rowCategory(row: GridRow | undefined, roadmap: Roadmap): RowCategory {
  const none: RowCategory = { epicId: null, featureId: null, teamId: null }
  if (!row) return none
  if (row.kind === 'ungrouped') return { ...none, teamId: row.teamId }
  if (row.kind === 'team' || row.kind === 'capacity') return { ...none, teamId: row.team.id }
  if (row.kind === 'epic') return { ...none, epicId: row.epic.id, teamId: row.teamId }
  if (row.kind === 'feature') return { epicId: row.epic.id, featureId: row.feature.id, teamId: row.teamId }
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
 * Pushes the epic > feature > activity tree for the given activities, with activities without a
 * feature last in an "Ungrouped" section. Collapsed epics, features and sections hide their children.
 * With `showEmpty`, epics and features are listed even when none of the activities are under them.
 */
function pushEpicTree(
  rows: GridRow[],
  roadmap: Roadmap,
  activities: Activity[],
  collapsedIds: Set<string>,
  teamId: string | null,
  showEmpty: boolean,
): void {
  const groupedBy: Grouping = teamId === null ? 'epic' : 'team'
  const activitiesOf = (featureId: string | null) =>
    activities.filter((activity) => activity.featureId === featureId).sort(byStartThenName)

  for (const epic of Object.values(roadmap.epics)) {
    const features = Object.values(roadmap.features)
      .filter((feature) => feature.epicId === epic.id)
      .map((feature) => ({ feature, activities: activitiesOf(feature.id) }))
      .filter((entry) => showEmpty || entry.activities.length > 0)
    if (!showEmpty && features.length === 0) continue

    const epicRow: GridRow = { kind: 'epic', epic, teamId }
    rows.push(epicRow)
    if (collapsedIds.has(rowId(epicRow))) continue

    for (const entry of features) {
      const featureRow: GridRow = { kind: 'feature', feature: entry.feature, epic, teamId }
      rows.push(featureRow)
      if (collapsedIds.has(rowId(featureRow))) continue
      for (const activity of entry.activities) rows.push(activityRow(roadmap, activity, groupedBy))
    }
  }

  // Activities whose feature or epic no longer exists also land here, so nothing goes missing.
  const isUnderEpic = (activity: Activity) => {
    const feature = activity.featureId ? roadmap.features[activity.featureId] : undefined
    return feature !== undefined && Object.hasOwn(roadmap.epics, feature.epicId)
  }
  const ungrouped = activities.filter((activity) => !isUnderEpic(activity)).sort(byStartThenName)
  if (ungrouped.length > 0) {
    const ungroupedRow: GridRow = { kind: 'ungrouped', teamId }
    rows.push(ungroupedRow)
    if (!collapsedIds.has(rowId(ungroupedRow))) {
      for (const activity of ungrouped) rows.push(activityRow(roadmap, activity, groupedBy))
    }
  }
}

/**
 * One section per team, holding that team's activities under their epics and features, and ending
 * with the team's capacity row. Only the epics and features the team has work in are shown.
 * Teams without activities are still listed, so work can be drawn in for them. A collapsed team
 * still shows its capacity, so load can be checked at a glance. The team filter shows just that team's section.
 */
export function buildTeamRows(roadmap: Roadmap, collapsedIds: Set<string>, teamFilter: string | null): GridRow[] {
  const rows: GridRow[] = []
  for (const team of Object.values(roadmap.teams)) {
    if (teamFilter !== null && team.id !== teamFilter) continue
    rows.push({ kind: 'team', team })
    if (!collapsedIds.has(team.id)) {
      const activities = Object.values(roadmap.activities).filter((activity) => activity.teamId === team.id)
      pushEpicTree(rows, roadmap, activities, collapsedIds, team.id, false)
    }
    rows.push({ kind: 'capacity', team })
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
  const activities = Object.values(roadmap.activities).filter(
    (activity) => teamFilter === null || activity.teamId === teamFilter,
  )
  pushEpicTree(rows, roadmap, activities, collapsedIds, null, true)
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
    if (Number.isFinite(position)) last = Math.max(last, Math.floor(position))
  }
  // A milestone decades away must not make the grid draw thousands of empty sprints.
  return Math.min(last, MAX_CHUNKS - 1)
}

/** A background that draws a faint vertical line at the start of every chunk. */
export const CHUNK_GRID_BACKGROUND = {
  backgroundImage: 'linear-gradient(to right, #e2e8f0 1px, transparent 1px)',
  backgroundSize: `${CHUNK_WIDTH}px 100%`,
}
