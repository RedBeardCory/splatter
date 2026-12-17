import { createId } from '../domain/ids'
import { ImportError } from '../exchange/exportFormat'
import { validateRoadmapData } from '../exchange/validate'
import { COLLECTION_NAMES } from '../domain/types'
import { applyChanges, changesMatchRoadmap, type EntityChange } from '../history/changes'
import type { HistoryEntry } from '../history/history'
import type { WorkspaceAction } from '../state/workspaceReducer'
import type { WorkspaceSync } from '../state/WorkspaceSync'
import type { MessageLink } from './MessageLink'
import { hasType, REPLAYED_ACTION_TYPES, type GuestMessage, type HostMessage } from './messages'

const VALID_TARGETS = new Set<string>(['settings', ...COLLECTION_NAMES])

type HostWorkspace = Pick<WorkspaceSync, 'getDocument' | 'applyAction'>

/**
 * Runs a live session from the host's browser. The host's copy is the single source of truth:
 * guests propose edits, the host checks and applies them, then every applied action is sent to all guests.
 */
export class HostSession {
  private guests = new Map<MessageLink, string>()
  private workspace: HostWorkspace
  private hostName: string
  private onParticipantsChange: (names: string[]) => void

  constructor(workspace: HostWorkspace, hostName: string, onParticipantsChange: (names: string[]) => void) {
    this.workspace = workspace
    this.hostName = hostName
    this.onParticipantsChange = onParticipantsChange
  }

  addGuest(link: MessageLink) {
    link.onMessage((message) => this.handleMessage(link, message))
    link.onClose(() => this.removeGuest(link))
  }

  /** Must be called after every action applied to the host's workspace (see WorkspaceSync.subscribe). */
  handleAppliedAction(action: WorkspaceAction) {
    if (action.type === 'switchBranch') return

    if (REPLAYED_ACTION_TYPES.includes(action.type)) {
      this.broadcast({ type: 'action', action })
    } else {
      this.broadcast({ type: 'snapshot', document: this.workspace.getDocument() })
    }
  }

  participantNames(): string[] {
    return [this.hostName, ...[...this.guests.values()].filter((name) => name !== '')]
  }

  close() {
    for (const link of this.guests.keys()) link.close()
    this.guests.clear()
    this.onParticipantsChange(this.participantNames())
  }

  private handleMessage(link: MessageLink, message: unknown) {
    if (!hasType(message)) return
    const guestMessage = message as GuestMessage

    switch (guestMessage.type) {
      case 'hello':
        this.guests.set(link, String(guestMessage.name || 'Guest').slice(0, 60))
        this.send(link, { type: 'welcome', document: this.workspace.getDocument() })
        this.announceParticipants()
        return
      case 'proposeEdit':
        this.handleProposedEdit(link, guestMessage.branchId, guestMessage.entry)
        return
      case 'requestUndo':
      case 'requestRedo':
        this.handleUndoRedo(link, guestMessage.type === 'requestUndo' ? 'undo' : 'redo', guestMessage.branchId)
        return
    }
  }

  private handleProposedEdit(link: MessageLink, branchId: unknown, entry: unknown) {
    const guestName = this.guests.get(link)
    const branch = typeof branchId === 'string' ? this.workspace.getDocument().branches[branchId] : undefined
    if (!guestName || !branch || !isEntryShaped(entry)) return

    if (!changesMatchRoadmap(branch.roadmap, entry.changes)) {
      this.reject(link, 'Someone else changed the same item first. Your view has been refreshed.')
      return
    }

    try {
      validateRoadmapData(applyChanges(branch.roadmap, entry.changes))
    } catch (error) {
      if (!(error instanceof ImportError)) throw error
      this.reject(link, 'That change was not valid and was ignored.')
      return
    }

    // The host decides who made the change, so a guest cannot record edits under someone else's name.
    const accepted: HistoryEntry = {
      id: createId(),
      kind: 'edit',
      timestamp: new Date().toISOString(),
      author: guestName,
      description: String(entry.description).slice(0, 300),
      changes: entry.changes,
    }
    this.workspace.applyAction({ type: 'recordEdit', branchId: branch.id, entry: accepted })
  }

  private handleUndoRedo(link: MessageLink, type: 'undo' | 'redo', branchId: unknown) {
    const guestName = this.guests.get(link)
    if (!guestName || typeof branchId !== 'string' || !this.workspace.getDocument().branches[branchId]) return

    const metadata = { id: createId(), timestamp: new Date().toISOString(), author: guestName }
    this.workspace.applyAction({ type, branchId, metadata })
  }

  private reject(link: MessageLink, reason: string) {
    this.send(link, { type: 'rejected', reason })
    this.send(link, { type: 'snapshot', document: this.workspace.getDocument() })
  }

  private removeGuest(link: MessageLink) {
    if (this.guests.delete(link)) this.announceParticipants()
  }

  private announceParticipants() {
    const names = this.participantNames()
    this.broadcast({ type: 'participants', names })
    this.onParticipantsChange(names)
  }

  private broadcast(message: HostMessage) {
    for (const [link, name] of this.guests) {
      if (name !== '') link.send(message)
    }
  }

  private send(link: MessageLink, message: HostMessage) {
    link.send(message)
  }
}

function isEntryShaped(value: unknown): value is HistoryEntry {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as { description?: unknown; changes?: unknown }
  return (
    typeof entry.description === 'string' &&
    Array.isArray(entry.changes) &&
    entry.changes.every((change: Partial<EntityChange>) => VALID_TARGETS.has(String(change?.collection)) && typeof change.id === 'string')
  )
}
