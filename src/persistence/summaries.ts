import { getDocumentName, type RoadmapDocument } from '../document/roadmapDocument'
import type { RoadmapSummary } from './RoadmapRepository'

export function summarise(document: RoadmapDocument): RoadmapSummary {
  return {
    id: document.id,
    name: getDocumentName(document),
    updatedAt: document.updatedAt,
    branchCount: Object.keys(document.branches).length,
  }
}

export function newestFirst(a: RoadmapSummary, b: RoadmapSummary): number {
  return b.updatedAt.localeCompare(a.updatedAt)
}
