import type { RoadmapDocument } from '../document/roadmapDocument'

export interface RoadmapSummary {
  id: string
  name: string
  updatedAt: string
  branchCount: number
}

/** Where roadmap documents are stored. The app only depends on this interface, not on IndexedDB. */
export interface RoadmapRepository {
  list(): Promise<RoadmapSummary[]>
  get(id: string): Promise<RoadmapDocument | undefined>
  save(document: RoadmapDocument): Promise<void>
  delete(id: string): Promise<void>
}
