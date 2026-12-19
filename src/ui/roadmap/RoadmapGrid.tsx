import { useMemo, useRef, useState } from 'react'
import { findOverallocations } from '../../domain/capacity'
import { findActivitiesWithWarnings } from '../../domain/dependencyRules'
import type { Grouping } from '../../persistence/preferences'
import { reorderActivity } from '../../domain/operations/activities'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { CapacityRow, CapacitySection } from './CapacitySection'
import { DependencyLines } from './DependencyLines'
import { HierarchyRow } from './HierarchyRow'
import { CHUNK_WIDTH, LABEL_WIDTH, ROW_HEIGHT, SPARE_CHUNKS, buildRows, buildTeamRows, lastUsedChunk, rowCategory, rowId } from './layout'
import { MilestoneMarkers } from './MilestoneMarkers'
import type { NewActivityDraft, PanelState } from './panelState'
import { TimelineHeader } from './TimelineHeader'
import { useInfiniteChunks } from './useInfiniteChunks'
import { useRangeSelect, type RangeSelection } from './useRangeSelect'
import type { RowReorder } from './useRowReorder'

interface RoadmapGridProps {
  teamFilter: string | null
  grouping: Grouping
  /** The new activity being filled in, if any. Its range stays highlighted while the form is open. */
  pendingDraft: NewActivityDraft | null
  onOpenPanel(panel: PanelState): void
}

export function RoadmapGrid({ teamFilter, grouping, pendingDraft, onOpenPanel }: RoadmapGridProps) {
  const roadmap = useRoadmap()
  const { perform } = useWorkspaceActions()
  const scrollRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const [submittedSelection, setSubmittedSelection] = useState<{ selection: RangeSelection; draft: NewActivityDraft } | null>(
    null,
  )
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set())

  const { chunkCount, handleScroll } = useInfiniteChunks(scrollRef, lastUsedChunk(roadmap) + 1 + SPARE_CHUNKS)
  const rows = useMemo(
    () => (grouping === 'team' ? buildTeamRows : buildRows)(roadmap, collapsedIds, teamFilter),
    [grouping, roadmap, collapsedIds, teamFilter],
  )
  const activitiesWithWarnings = useMemo(() => findActivitiesWithWarnings(roadmap), [roadmap])
  const overallocations = useMemo(
    () => findOverallocations(roadmap).filter((overallocation) => teamFilter === null || overallocation.teamId === teamFilter),
    [roadmap, teamFilter],
  )
  const { chunksByActivity, summaryByChunk } = useMemo(() => {
    const chunksByActivity = new Map<string, Set<number>>()
    const teamsByChunk = new Map<number, string[]>()
    for (const { teamId, chunk, assigned, capacity, activityIds } of overallocations) {
      for (const id of activityIds) chunksByActivity.set(id, (chunksByActivity.get(id) ?? new Set()).add(chunk))
      const teamName = roadmap.teams[teamId]?.name ?? 'A team'
      teamsByChunk.set(chunk, [...(teamsByChunk.get(chunk) ?? []), `${teamName}: ${assigned} of ${capacity} points`])
    }
    const summaryByChunk = new Map([...teamsByChunk].map(([chunk, teams]) => [chunk, teams.join(', ')]))
    return { chunksByActivity, summaryByChunk }
  }, [overallocations, roadmap.teams])

  const activityRows = new Map<string, number>()
  const rowIndexes = new Map<string, number>()
  rows.forEach((row, index) => {
    if (row.kind === 'activity') activityRows.set(row.activity.id, index)
    rowIndexes.set(rowId(row), index)
  })

  // Activities shown one after another under the same heading can be reordered with each other.
  const reorders = new Map<string, RowReorder>()
  for (let start = 0; start < rows.length; start++) {
    if (rows[start].kind !== 'activity') continue
    let end = start
    while (rows[end + 1]?.kind === 'activity') end++
    const activities = rows.slice(start, end + 1).flatMap((row) => (row.kind === 'activity' ? [row.activity] : []))
    if (activities.length > 1) {
      activities.forEach((activity, index) => {
        reorders.set(activity.id, {
          index,
          count: activities.length,
          onMove(toIndex) {
            // The activity that will be above it, once it has left its place.
            const above = activities.filter((other) => other.id !== activity.id)[toIndex - 1]
            perform(`Reordered "${activity.name}"`, (current) => reorderActivity(current, activity.id, above?.id ?? null))
          },
        })
      })
    }
    start = end
  }

  // A red stripe down each over-capacity sprint. Grouped by team it covers only that team's section,
  // from its heading to its capacity row; otherwise teams are mixed together, so it runs the full height.
  const overallocationStripes = overallocations.flatMap(({ teamId, chunk }) => {
    if (grouping !== 'team') return [{ key: `${chunk}`, chunk, firstRow: 0, rowCount: rows.length }]
    const firstRow = rowIndexes.get(teamId)
    const lastRow = rowIndexes.get(`${teamId}/capacity`)
    if (firstRow === undefined || lastRow === undefined) return []
    return [{ key: `${teamId}/${chunk}`, chunk, firstRow, rowCount: lastRow - firstRow + 1 }]
  })
  // Without grouping by team, two teams over in the same sprint would draw the same stripe twice.
  const stripes = [...new Map(overallocationStripes.map((stripe) => [stripe.key, stripe])).values()]

  const teams = Object.values(roadmap.teams).filter((team) => teamFilter === null || team.id === teamFilter)
  const timelineWidth = chunkCount * CHUNK_WIDTH
  // Spare rows at the bottom leave room to draw an activity that is not under any epic.
  const bodyHeight = (rows.length + 3) * ROW_HEIGHT

  const { dragSelection, selectHandlers } = useRangeSelect(bodyRef, (selection) => {
    const draft: NewActivityDraft = {
      ...rowCategory(rows[selection.rowIndex], roadmap),
      startChunk: selection.startChunk,
      chunkSpan: selection.chunkSpan,
    }
    setSubmittedSelection({ selection, draft })
    onOpenPanel({ kind: 'newActivity', draft })
  })
  const highlight =
    dragSelection ?? (submittedSelection && submittedSelection.draft === pendingDraft ? submittedSelection.selection : null)

  function toggleCollapsed(id: string) {
    setCollapsedIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div ref={scrollRef} onScroll={handleScroll} className="relative flex-1 overflow-auto bg-white">
      <div className="flex min-h-full flex-col" style={{ width: LABEL_WIDTH + timelineWidth }}>
        <TimelineHeader
          settings={roadmap.settings}
          chunkCount={chunkCount}
          rowsLabel={grouping === 'team' ? 'Team / Epic / Feature / Activity' : 'Epic / Feature / Activity'}
          overallocatedChunks={summaryByChunk}
        />

        <div
          ref={bodyRef}
          {...selectHandlers}
          className="relative flex-1 cursor-crosshair select-none"
          style={{ minHeight: bodyHeight }}
          title="Drag across the timeline to add an activity"
        >
          {stripes.map((stripe) => (
            <div
              key={stripe.key}
              data-testid="overallocated-sprint"
              className="pointer-events-none absolute z-0 bg-red-500/10"
              style={{
                left: LABEL_WIDTH + stripe.chunk * CHUNK_WIDTH,
                width: CHUNK_WIDTH,
                top: stripe.firstRow * ROW_HEIGHT,
                height: stripe.rowCount * ROW_HEIGHT,
              }}
            />
          ))}
          {rows.map((row) => {
            const id = rowId(row)
            if (row.kind === 'capacity') {
              return <CapacityRow key={id} roadmap={roadmap} team={row.team} chunkCount={chunkCount} onOpenPanel={onOpenPanel} />
            }
            return (
              <HierarchyRow
                key={id}
                row={row}
                roadmap={roadmap}
                isCollapsed={collapsedIds.has(id)}
                hasWarning={activitiesWithWarnings.has(id)}
                overallocatedChunks={chunksByActivity.get(id)}
                reorder={reorders.get(id)}
                onToggleCollapsed={toggleCollapsed}
                onOpenPanel={onOpenPanel}
              />
            )
          })}
          {rows.length === 0 && (
            <p className="sticky left-0 p-6 text-sm text-slate-500" style={{ width: LABEL_WIDTH * 2 }}>
              Nothing planned yet. Add a team, then drag across the timeline to add an activity.
            </p>
          )}

          {highlight && (
            <div
              data-testid="range-selection"
              className="pointer-events-none absolute z-[16] rounded border-2 border-dashed border-indigo-500 bg-indigo-500/15"
              style={{
                left: LABEL_WIDTH + highlight.startChunk * CHUNK_WIDTH + 2,
                width: highlight.chunkSpan * CHUNK_WIDTH - 4,
                top: highlight.rowIndex * ROW_HEIGHT + 4,
                height: ROW_HEIGHT - 8,
              }}
            />
          )}

          <div className="pointer-events-none absolute top-0 z-10" style={{ left: LABEL_WIDTH, width: timelineWidth, height: bodyHeight }}>
            <DependencyLines roadmap={roadmap} activityRows={activityRows} width={timelineWidth} height={bodyHeight} />
            <div className="pointer-events-auto">
              <MilestoneMarkers
                roadmap={roadmap}
                height={bodyHeight}
                onSelect={(milestoneId) => onOpenPanel({ kind: 'milestone', milestoneId })}
              />
            </div>
          </div>
        </div>

        {/* Grouped by team, each team's capacity is the last row of its own section instead. */}
        {grouping !== 'team' && teams.length > 0 && (
          <CapacitySection roadmap={roadmap} teams={teams} chunkCount={chunkCount} onOpenPanel={onOpenPanel} />
        )}
      </div>
    </div>
  )
}
