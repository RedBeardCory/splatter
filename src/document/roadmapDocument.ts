import { createEmptyRoadmap } from '../domain/operations/roadmaps'
import type { Roadmap, RoadmapSettings } from '../domain/types'
import { createEmptyHistory, type History } from '../history/history'

export const CURRENT_SCHEMA_VERSION = 3
export const MAIN_BRANCH_ID = 'main'

export interface Branch {
  id: string
  name: string
  /** The main roadmap as it was when this branch was forked. Used as the base for merging. Null for main. */
  forkedFromMain: Roadmap | null
  roadmap: Roadmap
  history: History
}

/** Everything stored for one roadmap: its main plan, experimental branches and their history. */
export interface RoadmapDocument {
  id: string
  schemaVersion: number
  createdAt: string
  updatedAt: string
  activeBranchId: string
  branches: Record<string, Branch>
}

export function createRoadmapDocument(id: string, settings: RoadmapSettings, now: string): RoadmapDocument {
  const roadmap = createEmptyRoadmap(settings.name, settings.sprintLength, settings.startMonth)
  return {
    id,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    createdAt: now,
    updatedAt: now,
    activeBranchId: MAIN_BRANCH_ID,
    branches: {
      [MAIN_BRANCH_ID]: {
        id: MAIN_BRANCH_ID,
        name: 'Main',
        forkedFromMain: null,
        roadmap,
        history: createEmptyHistory(),
      },
    },
  }
}

export function getActiveBranch(document: RoadmapDocument): Branch {
  return document.branches[document.activeBranchId] ?? document.branches[MAIN_BRANCH_ID]
}

export function getMainBranch(document: RoadmapDocument): Branch {
  return document.branches[MAIN_BRANCH_ID]
}

export function isMainBranch(branch: Branch): boolean {
  return branch.id === MAIN_BRANCH_ID
}

export function putBranch(document: RoadmapDocument, branch: Branch): RoadmapDocument {
  return { ...document, branches: { ...document.branches, [branch.id]: branch } }
}

/** The display name of a roadmap document, taken from its main branch. */
export function getDocumentName(document: RoadmapDocument): string {
  return getMainBranch(document).roadmap.settings.name
}
