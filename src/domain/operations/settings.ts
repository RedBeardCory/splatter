import { convertSprintLength } from '../sprintConversion'
import type { Roadmap, SprintLength, YearMonth } from '../types'
import { requireName } from './collections'

export function renameRoadmap(roadmap: Roadmap, name: string): Roadmap {
  return { ...roadmap, settings: { ...roadmap.settings, name: requireName(name) } }
}

export function setStartMonth(roadmap: Roadmap, startMonth: YearMonth): Roadmap {
  return { ...roadmap, settings: { ...roadmap.settings, startMonth } }
}

export function changeSprintLength(roadmap: Roadmap, sprintLength: SprintLength): Roadmap {
  return convertSprintLength(roadmap, sprintLength)
}
