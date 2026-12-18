/*
 * Upper bounds on the timeline. Roadmaps also arrive from files and from live-session guests,
 * and the grid draws one column per sprint and splits points sprint by sprint, so an unbounded
 * value (an activity spanning a billion sprints) would freeze the browser every time it is opened.
 */

/** Sprints a roadmap can use: chunk indexes run from 0 to MAX_CHUNKS - 1. 10 years of weekly sprints. */
export const MAX_CHUNKS = 520

/** Years a roadmap can start in. Dates are written with four-digit years. */
export const MIN_YEAR = 1000
export const MAX_YEAR = 9999

export function isChunkIndex(value: number): boolean {
  return Number.isInteger(value) && value >= 0 && value < MAX_CHUNKS
}

/** True when an activity starting at `startChunk` and running `chunkSpan` sprints fits in the timeline. */
export function fitsTimeline(startChunk: number, chunkSpan: number): boolean {
  return isChunkIndex(startChunk) && Number.isInteger(chunkSpan) && chunkSpan >= 1 && startChunk + chunkSpan <= MAX_CHUNKS
}
