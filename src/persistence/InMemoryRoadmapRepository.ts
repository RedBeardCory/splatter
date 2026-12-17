import type { RoadmapDocument } from '../document/roadmapDocument'
import type { RoadmapRepository, RoadmapSummary } from './RoadmapRepository'
import { newestFirst, summarise } from './summaries'

/** A repository that keeps everything in memory. Used by tests. */
export class InMemoryRoadmapRepository implements RoadmapRepository {
  private documents = new Map<string, RoadmapDocument>()

  async list(): Promise<RoadmapSummary[]> {
    return [...this.documents.values()].map(summarise).sort(newestFirst)
  }

  async get(id: string): Promise<RoadmapDocument | undefined> {
    return this.documents.get(id)
  }

  async save(document: RoadmapDocument): Promise<void> {
    this.documents.set(document.id, document)
  }

  async delete(id: string): Promise<void> {
    this.documents.delete(id)
  }
}
