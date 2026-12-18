import { deleteBranch, forkBranch, restartBranchFrom, switchBranch } from '../branching/branches'
import type { Roadmap } from '../domain/types'
import { getMainBranch, putBranch, type RoadmapDocument } from '../document/roadmapDocument'
import { applyChanges } from '../history/changes'
import { recordEdit, redo, undo, type EntryMetadata, type HistoryEntry } from '../history/history'
import { getOwn } from '../shared/ownKeys'

export type WorkspaceAction =
  | { type: 'recordEdit'; branchId: string; entry: HistoryEntry }
  | { type: 'undo'; branchId: string; metadata: EntryMetadata }
  | { type: 'redo'; branchId: string; metadata: EntryMetadata }
  | { type: 'switchBranch'; branchId: string }
  | { type: 'forkBranch'; branchId: string; name: string; timestamp: string }
  | { type: 'deleteBranch'; branchId: string; timestamp: string }
  | { type: 'commitBranch'; branchId: string; mergedRoadmap: Roadmap; entry: HistoryEntry; keepBranch: boolean }
  | { type: 'replaceDocument'; document: RoadmapDocument }

/**
 * All changes to an open roadmap document go through here.
 * Ids and timestamps arrive inside actions so the reducer stays pure.
 */
export function workspaceReducer(document: RoadmapDocument, action: WorkspaceAction): RoadmapDocument {
  switch (action.type) {
    case 'recordEdit': {
      const branch = getOwn(document.branches, action.branchId)
      if (!branch) return document
      const updated = putBranch(document, {
        ...branch,
        roadmap: applyChanges(branch.roadmap, action.entry.changes),
        history: recordEdit(branch.history, action.entry),
      })
      return { ...updated, updatedAt: action.entry.timestamp }
    }

    case 'undo':
    case 'redo': {
      const branch = getOwn(document.branches, action.branchId)
      if (!branch) return document
      const step = action.type === 'undo'
        ? undo(branch.roadmap, branch.history, action.metadata)
        : redo(branch.roadmap, branch.history, action.metadata)
      const updated = putBranch(document, { ...branch, roadmap: step.roadmap, history: step.history })
      return { ...updated, updatedAt: action.metadata.timestamp }
    }

    case 'switchBranch':
      return switchBranch(document, action.branchId)

    case 'forkBranch':
      return { ...forkBranch(document, action.branchId, action.name), updatedAt: action.timestamp }

    case 'deleteBranch':
      return { ...deleteBranch(document, action.branchId), updatedAt: action.timestamp }

    case 'commitBranch': {
      const branch = getOwn(document.branches, action.branchId)
      if (!branch) return document

      const main = getMainBranch(document)
      let updated = putBranch(document, {
        ...main,
        roadmap: action.mergedRoadmap,
        history: recordEdit(main.history, action.entry),
      })
      updated = action.keepBranch
        ? putBranch(updated, restartBranchFrom(branch, action.mergedRoadmap))
        : deleteBranch(updated, branch.id)
      return { ...updated, updatedAt: action.entry.timestamp }
    }

    case 'replaceDocument':
      return action.document
  }
}
