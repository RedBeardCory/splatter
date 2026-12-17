import { useState, type PointerEvent, type RefObject } from 'react'
import { CHUNK_WIDTH, LABEL_WIDTH, ROW_HEIGHT } from './layout'

/** A range of chunks picked on one row of the timeline. */
export interface RangeSelection {
  rowIndex: number
  startChunk: number
  chunkSpan: number
}

interface DragState {
  rowIndex: number
  anchorChunk: number
  currentChunk: number
  originX: number
  moved: boolean
}

/** How far the pointer must travel before a press counts as a drag rather than a click. */
const DRAG_THRESHOLD = 4

function toSelection(drag: DragState): RangeSelection {
  const startChunk = Math.min(drag.anchorChunk, drag.currentChunk)
  return { rowIndex: drag.rowIndex, startChunk, chunkSpan: Math.abs(drag.currentChunk - drag.anchorChunk) + 1 }
}

/**
 * Drag across empty timeline space to pick a range of chunks, snapping to whole chunks.
 * The body element must start at the left edge of the row labels and the top of the first row.
 * Touch is left alone so the timeline can still be scrolled with a finger.
 */
export function useRangeSelect(bodyRef: RefObject<HTMLDivElement | null>, onSelect: (selection: RangeSelection) => void) {
  const [drag, setDrag] = useState<DragState | null>(null)

  function chunkAt(clientX: number, rect: DOMRect): number {
    return Math.max(0, Math.floor((clientX - rect.left - LABEL_WIDTH) / CHUNK_WIDTH))
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    const body = bodyRef.current
    if (!body || event.button !== 0 || event.pointerType === 'touch') return
    const target = event.target as HTMLElement
    if (target.closest('[data-row-label], button, a, input, select')) return

    const rect = body.getBoundingClientRect()
    if (event.clientX - rect.left < LABEL_WIDTH) return

    event.preventDefault()
    body.setPointerCapture(event.pointerId)
    const chunk = chunkAt(event.clientX, rect)
    setDrag({
      rowIndex: Math.floor((event.clientY - rect.top) / ROW_HEIGHT),
      anchorChunk: chunk,
      currentChunk: chunk,
      originX: event.clientX,
      moved: false,
    })
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const body = bodyRef.current
    if (!drag || !body) return
    const currentChunk = chunkAt(event.clientX, body.getBoundingClientRect())
    const moved = drag.moved || Math.abs(event.clientX - drag.originX) >= DRAG_THRESHOLD
    if (currentChunk !== drag.currentChunk || moved !== drag.moved) setDrag({ ...drag, currentChunk, moved })
  }

  function handlePointerUp() {
    if (!drag) return
    if (drag.moved) onSelect(toSelection(drag))
    setDrag(null)
  }

  return {
    /** The range being dragged out, shown while the pointer is down. */
    dragSelection: drag?.moved ? toSelection(drag) : null,
    selectHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: () => setDrag(null),
    },
  }
}
