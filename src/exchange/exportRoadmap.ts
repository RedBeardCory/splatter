import { CURRENT_SCHEMA_VERSION, getDocumentName, type RoadmapDocument } from '../document/roadmapDocument'
import { EXPORT_FORMAT, type RoadmapExport } from './exportFormat'

export function createExport(document: RoadmapDocument, now: string): RoadmapExport {
  return { format: EXPORT_FORMAT, schemaVersion: CURRENT_SCHEMA_VERSION, exportedAt: now, document }
}

export function exportToJson(document: RoadmapDocument, now: string): string {
  return JSON.stringify(createExport(document, now), null, 2)
}

/** e.g. "platform-2027.splatter-v1.2027-03-01.json" */
export function exportFileName(document: RoadmapDocument, now: string): string {
  const slug = getDocumentName(document).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'roadmap'
  return `${slug}.splatter-v${CURRENT_SCHEMA_VERSION}.${now.slice(0, 10)}.json`
}
