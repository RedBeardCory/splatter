import type { RoadmapDocument } from '../document/roadmapDocument'
import { openDatabase } from './database'
import { requestPersistentStorage } from './persistentStorage'
import type { RoadmapRepository, RoadmapSummary } from './RoadmapRepository'
import { readStoredDocument, summariseStored } from './storedDocument'
import { newestFirst } from './summaries'

/** Stored documents are checked on every read (see readStoredDocument). */
export class IndexedDbRoadmapRepository implements RoadmapRepository {
  async list(): Promise<RoadmapSummary[]> {
    const database = await openDatabase()
    const documents = await database.getAll('roadmaps')
    return documents.map(summariseStored).filter((summary) => summary !== null).sort(newestFirst)
  }

  async get(id: string): Promise<RoadmapDocument | undefined> {
    const database = await openDatabase()
    const stored: unknown = await database.get('roadmaps', id)
    return stored === undefined ? undefined : readStoredDocument(stored)
  }

  async save(document: RoadmapDocument): Promise<void> {
    const database = await openDatabase()
    await database.put('roadmaps', document)
    requestPersistentStorage()
  }

  async delete(id: string): Promise<void> {
    const database = await openDatabase()
    await database.delete('roadmaps', id)
  }
}
