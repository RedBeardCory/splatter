import { createContext, useContext } from 'react'
import type { ConflictChoice, MergeResult } from '../branching/merge'
import type { Roadmap } from '../domain/types'
import type { Branch, RoadmapDocument } from '../document/roadmapDocument'

export interface WorkspaceState {
  document: RoadmapDocument
  activeBranch: Branch
  roadmap: Roadmap
}

/** A pure function from the domain layer, e.g. `(roadmap) => addEpic(roadmap, name, color)`. */
export type RoadmapOperation = (roadmap: Roadmap) => Roadmap

export interface WorkspaceActions {
  /**
   * Runs an operation on the active branch and records it in history.
   * Returns an error message if the operation broke a roadmap rule, otherwise null.
   */
  perform(description: string, operation: RoadmapOperation): string | null
  undo(): void
  redo(): void
  switchBranch(branchId: string): void
  forkBranch(name: string): void
  deleteBranch(branchId: string): void
  previewMerge(branchId: string): MergeResult
  commitBranch(branchId: string, result: MergeResult, choices: Record<string, ConflictChoice>, keepBranch: boolean): void
}

export const WorkspaceStateContext = createContext<WorkspaceState | null>(null)
export const WorkspaceActionsContext = createContext<WorkspaceActions | null>(null)

export function useWorkspace(): WorkspaceState {
  const state = useContext(WorkspaceStateContext)
  if (!state) throw new Error('useWorkspace must be used inside a WorkspaceProvider')
  return state
}

export function useRoadmap(): Roadmap {
  return useWorkspace().roadmap
}

export function useWorkspaceActions(): WorkspaceActions {
  const actions = useContext(WorkspaceActionsContext)
  if (!actions) throw new Error('useWorkspaceActions must be used inside a WorkspaceProvider')
  return actions
}
