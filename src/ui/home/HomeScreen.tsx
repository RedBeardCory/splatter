import { useCallback, useEffect, useState } from 'react'
import { createId } from '../../domain/ids'
import type { RoadmapSettings } from '../../domain/types'
import type { GuestSession } from '../../collaboration/GuestSession'
import { createRoadmapDocument, type RoadmapDocument } from '../../document/roadmapDocument'
import type { RoadmapSummary } from '../../persistence/RoadmapRepository'
import { useServices } from '../../state/ServicesContext'
import { Button } from '../common/Button'
import { JoinDialog } from '../collaboration/JoinDialog'
import { PreferencesDialog } from '../preferences/PreferencesDialog'
import { ImportButton } from './ImportButton'
import { NewRoadmapForm } from './NewRoadmapForm'
import { RoadmapList } from './RoadmapList'

interface HomeScreenProps {
  /** Opens the join dialog with this invite code, from a join link. */
  initialInviteCode?: string
  onOpen(id: string): void
  onJoinedLive(session: GuestSession, document: RoadmapDocument): void
}

export function HomeScreen({ initialInviteCode, onOpen, onJoinedLive }: HomeScreenProps) {
  const { roadmapRepository } = useServices()
  const [roadmaps, setRoadmaps] = useState<RoadmapSummary[] | null>(null)
  const [showPreferences, setShowPreferences] = useState(false)
  const [showJoin, setShowJoin] = useState(Boolean(initialInviteCode))

  const refresh = useCallback(() => roadmapRepository.list().then(setRoadmaps), [roadmapRepository])

  useEffect(() => {
    let cancelled = false
    void roadmapRepository.list().then((list) => {
      if (!cancelled) setRoadmaps(list)
    })
    return () => {
      cancelled = true
    }
  }, [roadmapRepository])

  async function handleCreate(settings: RoadmapSettings) {
    const document = createRoadmapDocument(createId(), settings, new Date().toISOString())
    await roadmapRepository.save(document)
    onOpen(document.id)
  }

  async function handleDelete(summary: RoadmapSummary) {
    if (!window.confirm(`Delete "${summary.name}"? This cannot be undone.`)) return
    await roadmapRepository.delete(summary.id)
    await refresh()
  }

  return (
    <main className="min-h-screen bg-slate-100">
      <div className="mx-auto max-w-3xl space-y-6 p-6">
        <header className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-800">Splatter roadmaps</h1>
          <Button variant="ghost" onClick={() => setShowPreferences(true)}>
            Preferences
          </Button>
        </header>
        {roadmaps && <RoadmapList roadmaps={roadmaps} onOpen={onOpen} onDelete={handleDelete} />}
        <NewRoadmapForm onCreate={handleCreate} />
        <div className="flex items-start gap-2">
          <ImportButton onImported={() => void refresh()} />
          <Button onClick={() => setShowJoin(true)}>Join a shared roadmap…</Button>
        </div>
      </div>
      {showPreferences && <PreferencesDialog onClose={() => setShowPreferences(false)} />}
      {showJoin && <JoinDialog initialInviteCode={initialInviteCode} onJoined={onJoinedLive} onClose={() => setShowJoin(false)} />}
    </main>
  )
}
