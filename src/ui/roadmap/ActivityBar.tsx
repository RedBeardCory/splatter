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
  onSelect(): void
}

export function ActivityBar({ activity, color, hasWarning, onSelect }: ActivityBarProps) {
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
  const warnings = [
    hasWarning && 'starts before a predecessor finishes',
    unallocated > 0 && `has ${unallocated} of ${activity.totalPoints} points not allocated to a sprint`,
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
        <div key={index} className="flex flex-1 items-center justify-center font-semibold text-slate-700">
          {index === 0 && hasWarning && <span className="mr-1 text-red-600">⚠</span>}
          {index === 0 && !hasWarning && unallocated > 0 && <span className="mr-1 text-amber-600">⚠</span>}
          {points}
        </div>
      ))}
      <div className="w-1.5 shrink-0 cursor-ew-resize" style={{ backgroundColor: color }} onPointerDown={startDrag('resize-end')} />
    </div>
  )
}
