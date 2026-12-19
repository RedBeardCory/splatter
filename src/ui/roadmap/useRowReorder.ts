import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { ROW_HEIGHT } from './layout'

/** Where an activity row sits among the rows it can be reordered with. */
export interface RowReorder {
  /** Its position among them, from 0. */
  index: number
  count: number
  /** Called with the position it should move to, which is never its current one. */
  onMove(toIndex: number): void
}

/** How far a row can be dragged: no further than the first and last of the rows it can be ordered with. */
export function clampDragOffset(offset: number, index: number, count: number): number {
  return Math.min((count - 1 - index) * ROW_HEIGHT, Math.max(-index * ROW_HEIGHT, offset))
}

/** The position a row dragged by `offset` pixels lands on, snapped to a whole row. */
export function dropIndex(offset: number, index: number, count: number): number {
  return index + Math.round(clampDragOffset(offset, index, count) / ROW_HEIGHT)
}

/**
 * Reorders a row by dragging its handle up or down, or with the arrow keys while the handle has focus.
 * The row follows the pointer (`offset`) and snaps to a whole row when released.
 */
export function useRowReorder(reorder: RowReorder | undefined) {
  const [drag, setDrag] = useState<{ originY: number; offset: number } | null>(null)
  const handleRef = useRef<HTMLButtonElement>(null)

  if (!reorder) return null
  const { index, count, onMove } = reorder

  function move(toIndex: number) {
    onMove(toIndex)
    // The row is moved in the page when the order changes: keep the keyboard on it.
    requestAnimationFrame(() => handleRef.current?.focus())
  }

  return {
    handleRef,
    isDragging: drag !== null,
    offset: drag?.offset ?? 0,
    targetIndex: drag ? dropIndex(drag.offset, index, count) : index,
    handleProps: {
      onPointerDown(event: PointerEvent<HTMLButtonElement>) {
        if (event.button !== 0) return
        // Not a drag across the timeline to add an activity, nor a click on the row.
        event.stopPropagation()
        event.currentTarget.setPointerCapture(event.pointerId)
        setDrag({ originY: event.clientY, offset: 0 })
      },
      onPointerMove(event: PointerEvent<HTMLButtonElement>) {
        if (drag) setDrag({ ...drag, offset: clampDragOffset(event.clientY - drag.originY, index, count) })
      },
      onPointerUp() {
        if (!drag) return
        const target = dropIndex(drag.offset, index, count)
        setDrag(null)
        if (target !== index) onMove(target)
      },
      onPointerCancel() {
        setDrag(null)
      },
      onClick(event: React.MouseEvent) {
        event.stopPropagation()
      },
      onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
        if (event.key === 'ArrowUp' && index > 0) move(index - 1)
        else if (event.key === 'ArrowDown' && index < count - 1) move(index + 1)
        else if (event.key === 'Home' && index > 0) move(0)
        else if (event.key === 'End' && index < count - 1) move(count - 1)
        else return
        event.preventDefault()
      },
    },
  }
}
