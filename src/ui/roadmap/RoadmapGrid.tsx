import { useMemo, useRef, useState } from 'react'
import { findActivitiesWithWarnings } from '../../domain/dependencyRules'
import type { Grouping } from '../../persistence/preferences'
import { useRoadmap } from '../../state/WorkspaceContext'
import { CapacitySection } from './CapacitySection'
import { DependencyLines } from './DependencyLines'
import { HierarchyRow } from './HierarchyRow'
import { CHUNK_WIDTH, LABEL_WIDTH, ROW_HEIGHT, SPARE_CHUNKS, buildRows, buildTeamRows, lastUsedChunk, rowCategory, rowId } from './layout'
import { MilestoneMarkers } from './MilestoneMarkers'
import type { NewActivityDraft, PanelState } from './panelState'
import { TimelineHeader } from './TimelineHeader'
import { useInfiniteChunks } from './useInfiniteChunks'
import { useRangeSelect, type RangeSelection } from './useRangeSelect'

interface RoadmapGridProps {
  teamFilter: string | null
  grouping: Grouping
  /** The new activity being filled in, if any. Its range stays highlighted while the form is open. */
  pendingDraft: NewActivityDraft | null
  onOpenPanel(panel: PanelState): void
}

export function RoadmapGrid({ teamFilter, grouping, pendingDraft, onOpenPanel }: RoadmapGridProps) {
  const roadmap = useRoadmap()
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

  const activityRows = new Map<string, number>()
  rows.forEach((row, index) => {
    if (row.kind === 'activity') activityRows.set(row.activity.id, index)
  })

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
          rowsLabel={grouping === 'team' ? 'Team / Activity' : 'Epic / Feature / Activity'}
        />

        <div
          ref={bodyRef}
          {...selectHandlers}
          className="relative flex-1 cursor-crosshair select-none"
          style={{ minHeight: bodyHeight }}
          title="Drag across the timeline to add an activity"
        >
          {rows.map((row) => {
            const id = rowId(row)
            return (
              <HierarchyRow
                key={id}
                row={row}
                roadmap={roadmap}
                isCollapsed={collapsedIds.has(id)}
                hasWarning={activitiesWithWarnings.has(id)}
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

        {teams.length > 0 && (
          <CapacitySection roadmap={roadmap} teams={teams} chunkCount={chunkCount} onOpenPanel={onOpenPanel} />
        )}
      </div>
    </div>
  )
}
