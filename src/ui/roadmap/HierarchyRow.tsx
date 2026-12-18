import { unallocatedPoints } from '../../domain/allocation'
import type { Roadmap } from '../../domain/types'
import { ActivityBar } from './ActivityBar'
import { CHUNK_GRID_BACKGROUND, LABEL_WIDTH, ROW_HEIGHT, UNGROUPED_COLOR, rowId, type GridRow } from './layout'
import type { PanelState } from './panelState'

/** Capacity rows are drawn by CapacityRow instead. */
type HierarchyGridRow = Exclude<GridRow, { kind: 'capacity' }>

interface HierarchyRowProps {
  row: HierarchyGridRow
  roadmap: Roadmap
  isCollapsed: boolean
  hasWarning: boolean
  overallocatedChunks?: ReadonlySet<number>
  onToggleCollapsed(id: string): void
  onOpenPanel(panel: PanelState): void
}

export function HierarchyRow({
  row,
  roadmap,
  isCollapsed,
  hasWarning,
  overallocatedChunks,
  onToggleCollapsed,
  onOpenPanel,
}: HierarchyRowProps) {
  return (
    <div className="flex border-b border-slate-100" style={{ height: ROW_HEIGHT }}>
      <div
        data-row-label
        className="group sticky left-0 z-20 flex shrink-0 items-center gap-1 border-r border-slate-200 bg-white pr-2 text-sm"
        style={{ width: LABEL_WIDTH }}
      >
        <RowLabel
          row={row}
          roadmap={roadmap}
          isCollapsed={isCollapsed}
          onToggleCollapsed={onToggleCollapsed}
          onOpenPanel={onOpenPanel}
        />
      </div>
      <div className="relative flex-1" style={CHUNK_GRID_BACKGROUND}>
        {row.kind === 'activity' && (
          <ActivityBar
            activity={row.activity}
            color={row.activity.color}
            hasWarning={hasWarning}
            overallocatedChunks={overallocatedChunks}
            onSelect={() => onOpenPanel({ kind: 'activity', activityId: row.activity.id })}
          />
        )}
      </div>
    </div>
  )
}

type RowLabelProps = Omit<HierarchyRowProps, 'hasWarning' | 'overallocatedChunks'>

/** Rows inside a team section sit one level deeper than the team row. */
function TeamIndent({ row }: { row: HierarchyGridRow }) {
  const inTeam = row.kind === 'activity' ? row.groupedBy === 'team' : row.kind !== 'team' && row.teamId !== null
  return inTeam ? <span className="w-4 shrink-0" /> : null
}

function RowLabel(props: RowLabelProps) {
  return (
    <>
      <TeamIndent row={props.row} />
      <RowContent {...props} />
    </>
  )
}

function RowContent({ row, roadmap, isCollapsed, onToggleCollapsed, onOpenPanel }: RowLabelProps) {
  if (row.kind === 'epic') {
    return (
      <>
        <CollapseToggle isCollapsed={isCollapsed} onClick={() => onToggleCollapsed(rowId(row))} />
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: row.epic.color }} />
        <button
          type="button"
          className="flex-1 truncate text-left font-semibold text-slate-800 hover:underline"
          onClick={() => onOpenPanel({ kind: 'epic', epicId: row.epic.id })}
        >
          {row.epic.name}
        </button>
        <AddButton label="Add feature" onClick={() => onOpenPanel({ kind: 'feature', featureId: null, epicId: row.epic.id })} />
      </>
    )
  }

  if (row.kind === 'ungrouped') {
    return (
      <>
        <CollapseToggle isCollapsed={isCollapsed} onClick={() => onToggleCollapsed(rowId(row))} />
        <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: UNGROUPED_COLOR }} />
        <span className="flex-1 truncate font-semibold text-slate-500">Ungrouped</span>
      </>
    )
  }

  if (row.kind === 'feature') {
    return (
      <>
        <span className="w-4 shrink-0" />
        <CollapseToggle isCollapsed={isCollapsed} onClick={() => onToggleCollapsed(rowId(row))} />
        <button
          type="button"
          className="flex-1 truncate text-left font-medium text-slate-700 hover:underline"
          onClick={() => onOpenPanel({ kind: 'feature', featureId: row.feature.id, epicId: row.feature.epicId })}
        >
          {row.feature.name}
        </button>
        <AddButton
          label="Add activity"
          onClick={() =>
            onOpenPanel({
              kind: 'newActivity',
              draft: { epicId: row.epic.id, featureId: row.feature.id, teamId: row.teamId, startChunk: 0, chunkSpan: 1 },
            })
          }
        />
      </>
    )
  }

  if (row.kind === 'team') {
    const activityCount = Object.values(roadmap.activities).filter((activity) => activity.teamId === row.team.id).length
    return (
      <>
        <CollapseToggle isCollapsed={isCollapsed} onClick={() => onToggleCollapsed(row.team.id)} />
        <button
          type="button"
          className="flex-1 truncate text-left font-semibold text-slate-800 hover:underline"
          onClick={() => onOpenPanel({ kind: 'teams' })}
        >
          {row.team.name}
        </button>
        <span className="shrink-0 text-xs text-slate-500">
          {activityCount} {activityCount === 1 ? 'activity' : 'activities'}
        </span>
        <AddButton
          label={`Add activity for ${row.team.name}`}
          onClick={() =>
            onOpenPanel({
              kind: 'newActivity',
              draft: { epicId: null, featureId: null, teamId: row.team.id, startChunk: 0, chunkSpan: 1 },
            })
          }
        />
      </>
    )
  }

  const team = roadmap.teams[row.activity.teamId]
  const unallocated = unallocatedPoints(row.activity)
  const byTeam = row.groupedBy === 'team'
  const indent = row.epic ? 'w-12' : 'w-5'
  return (
    <>
      <span className={`${indent} shrink-0`} />
      <button
        type="button"
        className="flex-1 truncate text-left text-slate-700 hover:underline"
        onClick={() => onOpenPanel({ kind: 'activity', activityId: row.activity.id })}
      >
        {row.activity.name}
      </button>
      {/* Grouped by team, the team is the section heading, so naming it again on each row is noise. */}
      {!byTeam && (
        <span className="max-w-20 shrink-0 truncate rounded bg-slate-100 px-1.5 text-xs text-slate-600">{team?.name}</span>
      )}
      {unallocated > 0 ? (
        <span
          className="shrink-0 rounded bg-amber-100 px-1 text-xs font-medium text-amber-800"
          title={`${unallocated} of ${row.activity.totalPoints} points are not allocated to a sprint`}
        >
          ⚠ {row.activity.totalPoints - unallocated}/{row.activity.totalPoints} pts
        </span>
      ) : (
        <span className="shrink-0 text-xs text-slate-500">{row.activity.totalPoints} pts</span>
      )}
    </>
  )
}

function CollapseToggle({ isCollapsed, onClick }: { isCollapsed: boolean; onClick(): void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-4 shrink-0 text-xs text-slate-500"
      aria-label={isCollapsed ? 'Expand' : 'Collapse'}
    >
      {isCollapsed ? '▸' : '▾'}
    </button>
  )
}

function AddButton({ label, onClick }: { label: string; onClick(): void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      className="shrink-0 rounded px-1 text-indigo-600 opacity-0 group-hover:opacity-100 hover:bg-indigo-50 focus:opacity-100 pointer-coarse:px-2.5 pointer-coarse:text-base pointer-coarse:opacity-100"
    >
      +
    </button>
  )
}
