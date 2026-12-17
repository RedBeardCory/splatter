import type { RoadmapDocument } from '../document/roadmapDocument'
import { ImportError } from '../exchange/exportFormat'
import { validateDocument } from '../exchange/validate'
import type { HistoryEntry } from '../history/history'
import type { WorkspaceAction } from '../state/workspaceReducer'
import type { RemoteEditor } from '../state/WorkspaceSync'
import type { MessageLink } from './MessageLink'
import { hasType, REPLAYED_ACTION_TYPES, type GuestMessage, type HostMessage } from './messages'

export interface GuestHandlers {
  onAction(action: WorkspaceAction): void
  onSnapshot(document: RoadmapDocument): void
  onRejected(reason: string): void
  onParticipants(names: string[]): void
  onDisconnect(): void
}

/**
 * A guest's side of a live session. Edits are sent to the host as proposals and only appear
 * once the host sends them back, so every participant sees changes in the same order.
 */
export class GuestSession implements RemoteEditor {
  private link: MessageLink
  private handlers: GuestHandlers | null = null
  /** Messages that arrived before the roadmap screen was ready to handle them. */
  private pending: HostMessage[] = []
  private disconnected = false
  private welcome: Promise<RoadmapDocument>

  constructor(link: MessageLink, name: string) {
    this.link = link
    this.welcome = new Promise((resolve, reject) => {
      link.onMessage((message) => {
        if (!hasType(message)) return
        const hostMessage = message as HostMessage
        if (hostMessage.type === 'welcome') {
          try {
            resolve(validateDocument(hostMessage.document))
          } catch (error) {
            reject(error instanceof ImportError ? error : new Error('The shared roadmap could not be read.'))
          }
          return
        }
        this.receive(hostMessage)
      })
      link.onClose(() => {
        this.disconnected = true
        reject(new Error('The connection closed.'))
        this.handlers?.onDisconnect()
      })
    })
    this.send({ type: 'hello', name })
  }

  waitForWelcome(): Promise<RoadmapDocument> {
    return this.welcome
  }

  /** Connects the session to the screen showing the shared roadmap. */
  bind(handlers: GuestHandlers) {
    this.handlers = handlers
    for (const message of this.pending) this.deliver(message)
    this.pending = []
    if (this.disconnected) handlers.onDisconnect()
  }

  unbind() {
    this.handlers = null
  }

  proposeEdit(branchId: string, entry: HistoryEntry) {
    this.send({ type: 'proposeEdit', branchId, entry })
  }

  requestUndo(branchId: string) {
    this.send({ type: 'requestUndo', branchId })
  }

  requestRedo(branchId: string) {
    this.send({ type: 'requestRedo', branchId })
  }

  leave() {
    this.link.close()
  }

  private send(message: GuestMessage) {
    this.link.send(message)
  }

  private receive(message: HostMessage) {
    if (this.handlers) this.deliver(message)
    else this.pending.push(message)
  }

  private deliver(message: HostMessage) {
    const handlers = this.handlers!
    switch (message.type) {
      case 'action':
        if (REPLAYED_ACTION_TYPES.includes(message.action.type)) handlers.onAction(message.action)
        return
      case 'snapshot':
        try {
          handlers.onSnapshot(validateDocument(message.document))
        } catch {
          handlers.onRejected('The host sent a roadmap that could not be read.')
        }
        return
      case 'rejected':
        handlers.onRejected(message.reason)
        return
      case 'participants':
        handlers.onParticipants(message.names)
        return
      case 'welcome':
        return
    }
  }
}
