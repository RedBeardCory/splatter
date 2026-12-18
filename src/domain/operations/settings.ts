import { fitsTimeline, isChunkIndex, MAX_CHUNKS } from '../limits'
import { convertSprintLength } from '../sprintConversion'
import type { Roadmap, SprintLength, YearMonth } from '../types'
import { DomainError, requireName } from './collections'

export function renameRoadmap(roadmap: Roadmap, name: string): Roadmap {
  return { ...roadmap, settings: { ...roadmap.settings, name: requireName(name) } }
}

export function setStartMonth(roadmap: Roadmap, startMonth: YearMonth): Roadmap {
  return { ...roadmap, settings: { ...roadmap.settings, startMonth } }
}

/** Switching to weekly sprints doubles every sprint number, which can push work past the end of the timeline. */
export function changeSprintLength(roadmap: Roadmap, sprintLength: SprintLength): Roadmap {
  const converted = convertSprintLength(roadmap, sprintLength)
  const activitiesFit = Object.values(converted.activities).every((a) => fitsTimeline(a.startChunk, a.chunkSpan))
  const overridesFit = Object.values(converted.teams).every((team) =>
    Object.keys(team.capacityOverrides).every((chunk) => isChunkIndex(Number(chunk))),
  )
  if (!activitiesFit || !overridesFit) {
    throw new DomainError(`A roadmap can hold at most ${MAX_CHUNKS} sprints. Shorten the plan before switching to weekly sprints.`)
  }
  return converted
}
