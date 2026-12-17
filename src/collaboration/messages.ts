import type { RoadmapDocument } from '../document/roadmapDocument'
import type { HistoryEntry } from '../history/history'
import type { WorkspaceAction } from '../state/workspaceReducer'

/** Sent from a guest to the host. */
export type GuestMessage =
  | { type: 'hello'; name: string }
  | { type: 'proposeEdit'; branchId: string; entry: HistoryEntry }
  | { type: 'requestUndo'; branchId: string }
  | { type: 'requestRedo'; branchId: string }

/** Sent from the host to guests. */
export type HostMessage =
  | { type: 'welcome'; document: RoadmapDocument }
  /** An edit, undo or redo the host has applied. Guests apply the same action to stay in step. */
  | { type: 'action'; action: WorkspaceAction }
  /** The whole document, sent after changes to branches (fork, commit, discard). */
  | { type: 'snapshot'; document: RoadmapDocument }
  | { type: 'rejected'; reason: string }
  | { type: 'participants'; names: string[] }

/** Actions that guests replay themselves. Anything else is sent as a full snapshot. */
export const REPLAYED_ACTION_TYPES: WorkspaceAction['type'][] = ['recordEdit', 'undo', 'redo']

export function hasType(message: unknown): message is { type: string } {
  return typeof message === 'object' && message !== null && typeof (message as { type?: unknown }).type === 'string'
}
