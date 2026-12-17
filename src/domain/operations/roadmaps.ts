import type { Roadmap, SprintLength, YearMonth } from '../types'

export function createEmptyRoadmap(name: string, sprintLength: SprintLength, startMonth: YearMonth): Roadmap {
  return {
    settings: { name, sprintLength, startMonth },
    teams: {},
    epics: {},
    features: {},
    activities: {},
    dependencies: {},
    milestones: {},
  }
}
