import { useEffect, useRef, useState } from 'react'
import type { RoadmapDocument } from '../../document/roadmapDocument'
import { DamagedRoadmapError, NewerVersionRoadmapError } from '../../persistence/storedDocument'
import { usePreferences } from '../../state/PreferencesContext'
import { useServices } from '../../state/ServicesContext'
import { WorkspaceProvider } from '../../state/WorkspaceProvider'
import { ShareControls } from '../collaboration/ShareControls'
import { reloadToUpdate } from '../app/reloadToUpdate'
import { Button } from '../common/Button'
import { RoadmapScreen } from './RoadmapScreen'

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; document: RoadmapDocument }
  /** The stored data failed its checks. It is shown, never opened, so it is never saved over either. */
  | { status: 'damaged'; reason: string }
  /** Saved by a newer version of the app. Like a damaged one it is never opened, so never saved over. */
  | { status: 'newer' }

interface RoadmapLoaderProps {
  documentId: string
  onClose(): void
  /**
   * Called instead of showing anything when the roadmap does not exist, e.g. it was deleted,
   * and when leaving a damaged one, so the app does not try to reopen either at the next start.
   */
  onMissing(): void
}

/** Loads a roadmap document from storage and opens it in a workspace. */
export function RoadmapLoader({ documentId, onClose, onMissing }: RoadmapLoaderProps) {
  const { roadmapRepository } = useServices()
  const { preferences } = usePreferences()
  const [loadState, setLoadState] = useState<LoadState>({ status: 'loading' })
  const onMissingRef = useRef(onMissing)
  useEffect(() => {
    onMissingRef.current = onMissing
  })

  useEffect(() => {
    let cancelled = false
    roadmapRepository.get(documentId).then(
      (document) => {
        if (cancelled) return
        if (document) setLoadState({ status: 'ready', document })
        else onMissingRef.current()
      },
      (error: unknown) => {
        if (cancelled) return
        if (error instanceof NewerVersionRoadmapError) return setLoadState({ status: 'newer' })
        const reason = error instanceof DamagedRoadmapError ? error.message : 'The roadmap could not be read from storage.'
        setLoadState({ status: 'damaged', reason })
      },
    )
    return () => {
      cancelled = true
    }
  }, [documentId, roadmapRepository])

  if (loadState.status === 'loading') return <p className="p-6 text-slate-500">Loading…</p>
  if (loadState.status === 'newer') {
    return (
      <div role="alert" className="mx-auto max-w-xl space-y-3 p-6">
        <h1 className="text-lg font-semibold text-slate-800">Splatter needs to update</h1>
        <p className="text-sm text-slate-600">
          This roadmap was saved by a newer version of Splatter than this one. Reload to update the app, then it will open.
          Nothing has been changed.
        </p>
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => void reloadToUpdate()}>
            Reload
          </Button>
          <Button onClick={onClose}>Back to roadmaps</Button>
        </div>
      </div>
    )
  }
  if (loadState.status === 'damaged') {
    return (
      <div role="alert" className="mx-auto max-w-xl space-y-3 p-6">
        <h1 className="text-lg font-semibold text-slate-800">This roadmap cannot be opened</h1>
        <p className="text-sm text-slate-600">Its saved data is damaged, so it was not opened. Nothing has been changed.</p>
        <p className="text-xs break-words text-slate-500">{loadState.reason}</p>
        <Button onClick={() => onMissingRef.current()}>Back to roadmaps</Button>
      </div>
    )
  }

  return (
    <WorkspaceProvider
      initialDocument={loadState.document}
      authorName={preferences.authorName}
      onDocumentChange={(document) => void roadmapRepository.save(document)}
    >
      <RoadmapScreen onClose={onClose} toolbarExtras={<ShareControls />} />
    </WorkspaceProvider>
  )
}
