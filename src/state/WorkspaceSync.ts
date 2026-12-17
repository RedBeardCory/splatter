import { createContext, useContext } from 'react'
import type { RoadmapDocument } from '../document/roadmapDocument'
import type { HistoryEntry } from '../history/history'
import type { WorkspaceAction } from './workspaceReducer'

/**
 * When set, edits are sent somewhere else to be applied (a live session's host)
 * instead of being applied to this browser's copy straight away.
 */
export interface RemoteEditor {
  proposeEdit(branchId: string, entry: HistoryEntry): void
  requestUndo(branchId: string): void
  requestRedo(branchId: string): void
}

export type ActionListener = (action: WorkspaceAction, document: RoadmapDocument) => void

/** Low-level access to the workspace for the live collaboration code. UI components should not need this. */
export interface WorkspaceSync {
  getDocument(): RoadmapDocument
  applyAction(action: WorkspaceAction): void
  /** Calls the listener after every action is applied. Returns a function that stops listening. */
  subscribe(listener: ActionListener): () => void
  setRemoteEditor(editor: RemoteEditor | null): void
}

export const WorkspaceSyncContext = createContext<WorkspaceSync | null>(null)

export function useWorkspaceSync(): WorkspaceSync {
  const sync = useContext(WorkspaceSyncContext)
  if (!sync) throw new Error('useWorkspaceSync must be used inside a WorkspaceProvider')
  return sync
}
