import { useRef, useState, type PointerEvent } from 'react'
import { CHUNK_WIDTH } from './layout'

export type DragMode = 'move' | 'resize-start' | 'resize-end'

export interface BarPlacement {
  startChunk: number
  chunkSpan: number
}

interface DragState {
  mode: DragMode
  originX: number
  deltaChunks: number
}

interface UseBarDragOptions {
  placement: BarPlacement
  onCommit(mode: DragMode, placement: BarPlacement): void
  onClick(): void
}

/** Works out where a bar would be after being dragged by some number of chunks. */
export function draggedPlacement(placement: BarPlacement, mode: DragMode, deltaChunks: number): BarPlacement {
  const { startChunk, chunkSpan } = placement
  const lastChunk = startChunk + chunkSpan - 1

  if (mode === 'move') {
    return { startChunk: Math.max(0, startChunk + deltaChunks), chunkSpan }
  }
  if (mode === 'resize-end') {
    return { startChunk, chunkSpan: Math.max(1, chunkSpan + deltaChunks) }
  }
  const newStart = Math.min(lastChunk, Math.max(0, startChunk + deltaChunks))
  return { startChunk: newStart, chunkSpan: lastChunk - newStart + 1 }
}

/**
 * Drag a bar to move it, or drag its edges to resize it, snapping to whole chunks.
 * A press without movement counts as a click.
 */
export function useBarDrag({ placement, onCommit, onClick }: UseBarDragOptions) {
  const [drag, setDrag] = useState<DragState | null>(null)
  const barRef = useRef<HTMLDivElement>(null)

  function startDrag(mode: DragMode) {
    return (event: PointerEvent) => {
      if (event.button !== 0) return
      event.stopPropagation()
      barRef.current?.setPointerCapture(event.pointerId)
      setDrag({ mode, originX: event.clientX, deltaChunks: 0 })
    }
  }

  function handlePointerMove(event: PointerEvent) {
    if (!drag) return
    const deltaChunks = Math.round((event.clientX - drag.originX) / CHUNK_WIDTH)
    if (deltaChunks !== drag.deltaChunks) setDrag({ ...drag, deltaChunks })
  }

  function handlePointerUp() {
    if (!drag) return
    if (drag.deltaChunks === 0) {
      onClick()
    } else {
      onCommit(drag.mode, draggedPlacement(placement, drag.mode, drag.deltaChunks))
    }
    setDrag(null)
  }

  return {
    barRef,
    isDragging: drag !== null,
    preview: drag ? draggedPlacement(placement, drag.mode, drag.deltaChunks) : placement,
    startDrag,
    barHandlers: {
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: () => setDrag(null),
    },
  }
}
