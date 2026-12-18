import { evenSplit, getActivityAllocation, unallocatedPoints } from '../../domain/allocation'
import type { Activity } from '../../domain/types'
import { useWorkspaceActions } from '../../state/WorkspaceContext'
import { CHUNK_WIDTH } from './layout'
import { useBarDrag, type BarPlacement, type DragMode } from './useBarDrag'
import { moveActivity, placeActivity } from '../../domain/operations/activities'

interface ActivityBarProps {
  activity: Activity
  color: string
  hasWarning: boolean
  /** Sprints where this activity's team is over capacity. Those parts of the bar are highlighted. */
  overallocatedChunks?: ReadonlySet<number>
  onSelect(): void
}

const NO_CHUNKS: ReadonlySet<number> = new Set()

export function ActivityBar({ activity, color, hasWarning, overallocatedChunks = NO_CHUNKS, onSelect }: ActivityBarProps) {
  const { perform } = useWorkspaceActions()

  function commit(mode: DragMode, placement: BarPlacement) {
    if (mode === 'move') {
      perform(`Moved "${activity.name}"`, (roadmap) => moveActivity(roadmap, activity.id, placement.startChunk))
    } else {
      perform(`Resized "${activity.name}"`, (roadmap) =>
        placeActivity(roadmap, activity.id, { ...placement, totalPoints: activity.totalPoints }),
      )
    }
  }

  const { barRef, isDragging, preview, startDrag, barHandlers } = useBarDrag({
    placement: { startChunk: activity.startChunk, chunkSpan: activity.chunkSpan },
    onCommit: commit,
    onClick: onSelect,
  })

  // While resizing, show what an even split would look like, because resizing resets the allocation.
  const spanChanged = preview.chunkSpan !== activity.chunkSpan
  const allocation = spanChanged ? evenSplit(activity.totalPoints, preview.chunkSpan) : getActivityAllocation(activity)
  const unallocated = spanChanged ? 0 : unallocatedPoints(activity)
  // Mid-drag the bar is somewhere new, so the over-capacity sprints worked out for where it was no longer apply.
  const placementChanged = spanChanged || preview.startChunk !== activity.startChunk
  const isOverallocated = (index: number) => !placementChanged && overallocatedChunks.has(activity.startChunk + index)
  const overallocatedCount = placementChanged ? 0 : allocation.filter((_, index) => isOverallocated(index)).length
  const warnings = [
    hasWarning && 'starts before a predecessor finishes',
    unallocated > 0 && `has ${unallocated} of ${activity.totalPoints} points not allocated to a sprint`,
    overallocatedCount > 0 &&
      `has points in ${overallocatedCount === 1 ? 'a sprint' : `${overallocatedCount} sprints`} where the team is over capacity`,
  ].filter(Boolean)
  const borderClass = hasWarning ? 'border-red-500 border-2' : unallocated > 0 ? 'border-amber-500 border-2 border-dashed' : 'border-black/20'

  return (
    <div
      ref={barRef}
      {...barHandlers}
      onPointerDown={startDrag('move')}
      className={`absolute top-1 bottom-1 flex cursor-grab touch-none items-stretch overflow-hidden rounded border text-xs select-none ${
        isDragging ? 'z-[15] cursor-grabbing opacity-80 shadow-lg' : 'z-10'
      } ${borderClass}`}
      style={{
        left: preview.startChunk * CHUNK_WIDTH + 2,
        width: preview.chunkSpan * CHUNK_WIDTH - 4,
        backgroundColor: `${color}33`,
      }}
      title={warnings.length > 0 ? `${activity.name} ${warnings.join(' and ')}` : activity.name}
    >
      <div className="w-1.5 shrink-0 cursor-ew-resize" style={{ backgroundColor: color }} onPointerDown={startDrag('resize-start')} />
      {allocation.map((points, index) => (
        <div
          key={index}
          data-overallocated={isOverallocated(index) || undefined}
          className={`flex flex-1 items-center justify-center font-semibold ${
            isOverallocated(index) ? 'bg-red-500/30 text-red-800 shadow-[inset_0_-3px_0_#dc2626]' : 'text-slate-700'
          }`}
        >
          {index === 0 && hasWarning && <span className="mr-1 text-red-600">⚠</span>}
          {index === 0 && !hasWarning && unallocated > 0 && <span className="mr-1 text-amber-600">⚠</span>}
          {points}
        </div>
      ))}
      <div className="w-1.5 shrink-0 cursor-ew-resize" style={{ backgroundColor: color }} onPointerDown={startDrag('resize-end')} />
    </div>
  )
}
