import type { RoadmapDocument } from '../document/roadmapDocument'
import { openDatabase } from './database'
import type { RoadmapRepository, RoadmapSummary } from './RoadmapRepository'
import { newestFirst, summarise } from './summaries'

export class IndexedDbRoadmapRepository implements RoadmapRepository {
  async list(): Promise<RoadmapSummary[]> {
    const database = await openDatabase()
    const documents = await database.getAll('roadmaps')
    return documents.map(summarise).sort(newestFirst)
  }

  async get(id: string): Promise<RoadmapDocument | undefined> {
    const database = await openDatabase()
    return database.get('roadmaps', id)
  }

  async save(document: RoadmapDocument): Promise<void> {
    const database = await openDatabase()
    await database.put('roadmaps', document)
  }

  async delete(id: string): Promise<void> {
    const database = await openDatabase()
    await database.delete('roadmaps', id)
  }
}
