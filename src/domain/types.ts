export type SprintLength = 'weekly' | 'fortnightly'

/** Chunk indexes are zero-based internally and shown to users as "Sprint 1", "Sprint 2", ... */
export type ChunkIndex = number

export interface YearMonth {
  year: number
  /** 1 = January, 12 = December */
  month: number
}

export interface RoadmapSettings {
  name: string
  sprintLength: SprintLength
  startMonth: YearMonth
}

export interface Team {
  id: string
  name: string
  defaultCapacity: number
  /** Capacity for specific chunks that differ from the default, keyed by chunk index. */
  capacityOverrides: Record<ChunkIndex, number>
}

export interface Epic {
  id: string
  name: string
  color: string
}

export interface Feature {
  id: string
  epicId: string
  name: string
}

export interface Activity {
  id: string
  /** Null when the activity is not grouped under an epic and feature. */
  featureId: string | null
  teamId: string
  name: string
  startChunk: ChunkIndex
  chunkSpan: number
  totalPoints: number
  /** Points per chunk entered by hand. When null, points are split evenly across the span. */
  manualAllocation: number[] | null
  /** Bar colour, as #rrggbb. Random for a new activity until changed by hand. */
  color: string
  /**
   * Position among the activities listed under the same feature, lowest first. Set by dragging an
   * activity to a new place. Missing (activities from before ordering existed) counts as 0, and
   * activities with the same value are listed by start sprint, then name.
   */
  order?: number
}

export interface Dependency {
  id: string
  predecessorId: string
  successorId: string
}

export interface Milestone {
  id: string
  label: string
  /** ISO date, yyyy-mm-dd */
  date: string
}

export interface Roadmap {
  settings: RoadmapSettings
  teams: Record<string, Team>
  epics: Record<string, Epic>
  features: Record<string, Feature>
  activities: Record<string, Activity>
  dependencies: Record<string, Dependency>
  milestones: Record<string, Milestone>
}

/** The names of the entity collections inside a Roadmap. */
export type CollectionName = 'teams' | 'epics' | 'features' | 'activities' | 'dependencies' | 'milestones'

export const COLLECTION_NAMES: CollectionName[] = [
  'teams',
  'epics',
  'features',
  'activities',
  'dependencies',
  'milestones',
]
