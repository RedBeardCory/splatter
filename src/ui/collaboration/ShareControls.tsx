import { useEffect, useRef, useState } from 'react'
import { HostSession } from '../../collaboration/HostSession'
import { iceServersFromPreferences } from '../../collaboration/iceServers'
import type { PeerLink } from '../../collaboration/PeerLink'
import { usePreferences } from '../../state/PreferencesContext'
import { useWorkspaceSync } from '../../state/WorkspaceSync'
import { Button } from '../common/Button'
import { ShareDialog } from './ShareDialog'

/** The host's "Share live" button. The session lives as long as the roadmap stays open. */
export function ShareControls() {
  const sync = useWorkspaceSync()
  const { preferences } = usePreferences()
  const [participants, setParticipants] = useState<string[]>([])
  const [showDialog, setShowDialog] = useState(false)
  const sessionRef = useRef<{ session: HostSession; unsubscribe(): void } | null>(null)

  function stopSharing() {
    sessionRef.current?.unsubscribe()
    sessionRef.current?.session.close()
    sessionRef.current = null
    setParticipants([])
  }

  useEffect(() => stopSharing, [])

  function handleGuestConnected(link: PeerLink) {
    if (!sessionRef.current) {
      const session = new HostSession(sync, preferences.authorName, setParticipants)
      const unsubscribe = sync.subscribe((action) => session.handleAppliedAction(action))
      sessionRef.current = { session, unsubscribe }
    }
    sessionRef.current.session.addGuest(link)
  }

  const guestCount = Math.max(0, participants.length - 1)

  return (
    <>
      <Button onClick={() => setShowDialog(true)} variant={guestCount > 0 ? 'primary' : 'secondary'}>
        {guestCount > 0 ? `Live · ${guestCount} ${guestCount === 1 ? 'guest' : 'guests'}` : 'Share live'}
      </Button>
      {showDialog && (
        <ShareDialog
          iceServers={iceServersFromPreferences(preferences)}
          participants={participants}
          onGuestConnected={handleGuestConnected}
          onStopSharing={stopSharing}
          onClose={() => setShowDialog(false)}
        />
      )}
    </>
  )
}
