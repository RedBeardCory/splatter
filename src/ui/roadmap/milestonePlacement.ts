import { dateToChunkPosition } from '../../domain/timelineScale'
import type { Milestone, Roadmap } from '../../domain/types'
import { CHUNK_WIDTH } from './layout'

export const LANE_HEIGHT = 20
const APPROXIMATE_CHARACTER_WIDTH = 7
const LABEL_PADDING = 20

export interface PlacedMilestone {
  milestone: Milestone
  x: number
  lane: number
}

/** Puts overlapping labels on separate lanes so they don't cover each other. */
export function placeMilestones(roadmap: Roadmap): PlacedMilestone[] {
  const { startMonth, sprintLength } = roadmap.settings
  const positioned = Object.values(roadmap.milestones)
    .map((milestone) => ({ milestone, x: dateToChunkPosition(milestone.date, startMonth, sprintLength) * CHUNK_WIDTH }))
    .filter(({ x }) => x >= 0)
    .sort((a, b) => a.x - b.x)

  const laneEnds: number[] = []
  return positioned.map(({ milestone, x }) => {
    let lane = laneEnds.findIndex((end) => end < x)
    if (lane === -1) lane = laneEnds.length
    laneEnds[lane] = x + milestone.label.length * APPROXIMATE_CHARACTER_WIDTH + LABEL_PADDING
    return { milestone, x, lane }
  })
}
