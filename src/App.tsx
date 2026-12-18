import { useEffect, useState } from 'react'
import type { GuestSession } from './collaboration/GuestSession'
import { clearJoinFromAddressBar, inviteCodeFromHash } from './collaboration/joinLink'
import type { RoadmapDocument } from './document/roadmapDocument'
import { usePreferences } from './state/PreferencesContext'
import { GuestRoadmap } from './ui/collaboration/GuestRoadmap'
import { HomeScreen } from './ui/home/HomeScreen'
import { AuthorNamePrompt } from './ui/preferences/AuthorNamePrompt'
import { RoadmapLoader } from './ui/roadmap/RoadmapLoader'

type View =
  | { kind: 'home'; inviteCode?: string }
  | { kind: 'roadmap'; documentId: string }
  | { kind: 'live'; session: GuestSession; document: RoadmapDocument }

export function App() {
  const { preferences, updatePreferences } = usePreferences()
  const [view, setView] = useState<View>(() => {
    // A join link (usually from scanning the host's QR code) wins over reopening the last roadmap.
    const inviteCode = inviteCodeFromHash(window.location.hash)
    if (inviteCode) return { kind: 'home', inviteCode }
    return preferences.lastRoadmapId ? { kind: 'roadmap', documentId: preferences.lastRoadmapId } : { kind: 'home' }
  })
  // Reloading should not try to join again with the same, by then used, invite.
  useEffect(clearJoinFromAddressBar, [])
  const goHome = () => setView({ kind: 'home' })

  function openRoadmap(documentId: string) {
    updatePreferences({ lastRoadmapId: documentId })
    setView({ kind: 'roadmap', documentId })
  }

  /** The remembered roadmap was deleted: forget it and show the list instead. */
  function forgetMissingRoadmap(documentId: string) {
    if (preferences.lastRoadmapId === documentId) updatePreferences({ lastRoadmapId: '' })
    goHome()
  }

  if (!preferences.authorName) return <AuthorNamePrompt />

  switch (view.kind) {
    case 'home':
      return (
        <HomeScreen
          initialInviteCode={view.inviteCode}
          onOpen={openRoadmap}
          onJoinedLive={(session, document) => setView({ kind: 'live', session, document })}
        />
      )
    case 'roadmap':
      return (
        <RoadmapLoader
          key={view.documentId}
          documentId={view.documentId}
          onClose={goHome}
          onMissing={() => forgetMissingRoadmap(view.documentId)}
        />
      )
    case 'live':
      return <GuestRoadmap session={view.session} initialDocument={view.document} onLeave={goHome} />
  }
}
