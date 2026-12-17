import type { Roadmap } from '../domain/types'
import { createEmptyHistory } from '../history/history'
import { getMainBranch, putBranch, type Branch, type RoadmapDocument, MAIN_BRANCH_ID } from '../document/roadmapDocument'

/** Creates an experimental copy of main and makes it the active branch. */
export function forkBranch(document: RoadmapDocument, branchId: string, name: string): RoadmapDocument {
  const main = getMainBranch(document)
  const branch: Branch = {
    id: branchId,
    name: name.trim() || 'Experiment',
    forkedFromMain: main.roadmap,
    roadmap: main.roadmap,
    history: createEmptyHistory(),
  }
  return { ...putBranch(document, branch), activeBranchId: branchId }
}

export function deleteBranch(document: RoadmapDocument, branchId: string): RoadmapDocument {
  if (branchId === MAIN_BRANCH_ID) return document

  const branches = { ...document.branches }
  delete branches[branchId]
  const activeBranchId = document.activeBranchId === branchId ? MAIN_BRANCH_ID : document.activeBranchId
  return { ...document, branches, activeBranchId }
}

/**
 * After a commit, a kept branch starts again from the new main so the next merge only sees new changes.
 * Its audit log is kept, but earlier edits can no longer be undone on the branch.
 */
export function restartBranchFrom(branch: Branch, mainRoadmap: Roadmap): Branch {
  return {
    ...branch,
    forkedFromMain: mainRoadmap,
    roadmap: mainRoadmap,
    history: { ...branch.history, undoStack: [], redoStack: [] },
  }
}

export function switchBranch(document: RoadmapDocument, branchId: string): RoadmapDocument {
  if (!document.branches[branchId]) return document
  return { ...document, activeBranchId: branchId }
}
