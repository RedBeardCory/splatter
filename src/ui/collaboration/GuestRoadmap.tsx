import { useEffect, useState } from 'react'
import type { GuestSession } from '../../collaboration/GuestSession'
import { createId } from '../../domain/ids'
import type { RoadmapDocument } from '../../document/roadmapDocument'
import { usePreferences } from '../../state/PreferencesContext'
import { useServices } from '../../state/ServicesContext'
import { useWorkspace } from '../../state/WorkspaceContext'
import { WorkspaceProvider } from '../../state/WorkspaceProvider'
import { useWorkspaceSync } from '../../state/WorkspaceSync'
import { Button } from '../common/Button'
import { RoadmapScreen } from '../roadmap/RoadmapScreen'

interface GuestRoadmapProps {
  session: GuestSession
  initialDocument: RoadmapDocument
  onLeave(): void
}

interface ConnectionStatus {
  connected: boolean
  participants: string[]
  notice: string | null
}

/** A roadmap someone else is sharing live. Nothing is stored unless the guest saves a copy. */
export function GuestRoadmap({ session, initialDocument, onLeave }: GuestRoadmapProps) {
  const { preferences } = usePreferences()
  const [status, setStatus] = useState<ConnectionStatus>({ connected: true, participants: [], notice: null })

  function handleLeave() {
    session.leave()
    onLeave()
  }

  return (
    <WorkspaceProvider initialDocument={initialDocument} authorName={preferences.authorName}>
      <GuestSessionBinder session={session} onStatusChange={setStatus} />
      <RoadmapScreen
        onClose={handleLeave}
        canManageBranches={false}
        toolbarExtras={<GuestStatus status={status} onDismissNotice={() => setStatus({ ...status, notice: null })} />}
      />
    </WorkspaceProvider>
  )
}

interface GuestSessionBinderProps {
  session: GuestSession
  onStatusChange(update: (status: ConnectionStatus) => ConnectionStatus): void
}

/** Routes the guest's edits to the host, and applies what the host sends back. */
function GuestSessionBinder({ session, onStatusChange }: GuestSessionBinderProps) {
  const sync = useWorkspaceSync()

  useEffect(() => {
    sync.setRemoteEditor(session)
    session.bind({
      onAction: (action) => sync.applyAction(action),
      onSnapshot(document) {
        // Keep looking at the same branch if it still exists.
        const activeBranchId = sync.getDocument().activeBranchId
        const keepBranch = activeBranchId in document.branches
        sync.applyAction({ type: 'replaceDocument', document: { ...document, activeBranchId: keepBranch ? activeBranchId : 'main' } })
      },
      onRejected: (reason) => onStatusChange((status) => ({ ...status, notice: reason })),
      onParticipants: (participants) => onStatusChange((status) => ({ ...status, participants })),
      onDisconnect() {
        // Once disconnected, edits apply to this browser's copy only.
        sync.setRemoteEditor(null)
        onStatusChange((status) => ({
          ...status,
          connected: false,
          notice: 'The host has disconnected. You can keep working on this copy and save it.',
        }))
      },
    })
    return () => {
      session.unbind()
      sync.setRemoteEditor(null)
    }
  }, [session, sync, onStatusChange])

  return null
}

function GuestStatus({ status, onDismissNotice }: { status: ConnectionStatus; onDismissNotice(): void }) {
  const { roadmapRepository } = useServices()
  const { document } = useWorkspace()
  const [savedMessage, setSavedMessage] = useState<string | null>(null)

  async function handleSaveCopy() {
    await roadmapRepository.save({ ...document, id: createId(), activeBranchId: 'main' })
    setSavedMessage('Saved to your roadmaps')
  }

  return (
    <div className="flex items-center gap-2">
      <span
        className={`rounded px-2 py-1 text-xs font-medium ${status.connected ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'}`}
        title={status.participants.join(', ')}
      >
        {status.connected ? `Live with ${status.participants.length} people` : 'Disconnected'}
      </span>
      <Button onClick={handleSaveCopy}>{savedMessage ?? 'Save a copy'}</Button>
      {status.notice && (
        <button type="button" onClick={onDismissNotice} className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">
          {status.notice} ✕
        </button>
      )}
    </div>
  )
}
