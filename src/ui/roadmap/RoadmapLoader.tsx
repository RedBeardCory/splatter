import { useEffect, useRef, useState } from 'react'
import type { RoadmapDocument } from '../../document/roadmapDocument'
import { usePreferences } from '../../state/PreferencesContext'
import { useServices } from '../../state/ServicesContext'
import { WorkspaceProvider } from '../../state/WorkspaceProvider'
import { ShareControls } from '../collaboration/ShareControls'
import { RoadmapScreen } from './RoadmapScreen'

type LoadState = { status: 'loading' } | { status: 'ready'; document: RoadmapDocument }

interface RoadmapLoaderProps {
  documentId: string
  onClose(): void
  /** Called instead of showing anything when the roadmap does not exist, e.g. it was deleted. */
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
    void roadmapRepository.get(documentId).then((document) => {
      if (cancelled) return
      if (document) setLoadState({ status: 'ready', document })
      else onMissingRef.current()
    })
    return () => {
      cancelled = true
    }
  }, [documentId, roadmapRepository])

  if (loadState.status === 'loading') return <p className="p-6 text-slate-500">Loading…</p>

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
