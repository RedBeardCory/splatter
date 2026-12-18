import type { RoadmapDocument } from '../document/roadmapDocument'

export interface RoadmapSummary {
  id: string
  name: string
  updatedAt: string
  branchCount: number
  /** The stored data failed its checks, so the roadmap cannot be opened, only deleted. */
  damaged?: boolean
  /** Of the damaged ones: saved by a newer version of the app. It is intact, and reloading to update opens it. */
  newerVersion?: boolean
}

/** Where roadmap documents are stored. The app only depends on this interface, not on IndexedDB. */
export interface RoadmapRepository {
  list(): Promise<RoadmapSummary[]>
  get(id: string): Promise<RoadmapDocument | undefined>
  save(document: RoadmapDocument): Promise<void>
  delete(id: string): Promise<void>
}
