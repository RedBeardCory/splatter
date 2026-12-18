import { useCallback, useState, type RefObject } from 'react'
import { MAX_CHUNKS } from '../../domain/limits'
import { CHUNK_WIDTH } from './layout'

const CHUNKS_ADDED_PER_STEP = 8
/** Start adding chunks when the visible area gets this close to the right edge. */
const EXTEND_THRESHOLD_PX = CHUNK_WIDTH * 4

/**
 * Makes the timeline feel endless: scrolling near the right edge adds more chunks.
 * Only the number of chunks drawn grows; nothing is stored for empty chunks. It stops at MAX_CHUNKS.
 */
export function useInfiniteChunks(scrollRef: RefObject<HTMLElement | null>, minimumCount: number) {
  const [scrolledCount, setScrolledCount] = useState(0)
  const chunkCount = Math.min(MAX_CHUNKS, Math.max(minimumCount, scrolledCount))

  const handleScroll = useCallback(() => {
    const element = scrollRef.current
    if (!element) return

    const distanceToEnd = element.scrollWidth - (element.scrollLeft + element.clientWidth)
    if (distanceToEnd < EXTEND_THRESHOLD_PX) {
      setScrolledCount(chunkCount + CHUNKS_ADDED_PER_STEP)
    }
  }, [scrollRef, chunkCount])

  return { chunkCount, handleScroll }
}
