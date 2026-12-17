import type { RoadmapDocument } from '../document/roadmapDocument'

export const EXPORT_FORMAT = 'splatter-roadmap'

/** The JSON file written by "Export". `schemaVersion` lets newer versions of the app upgrade old files. */
export interface RoadmapExport {
  format: typeof EXPORT_FORMAT
  schemaVersion: number
  exportedAt: string
  document: RoadmapDocument
}

/** Thrown when a file cannot be imported. The message is shown to the user. */
export class ImportError extends Error {}
