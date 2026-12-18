import { useEffect, useRef, useState } from 'react'
import { GuestSession } from '../../collaboration/GuestSession'
import { iceServersFromPreferences } from '../../collaboration/iceServers'
import { connectionCodeFrom } from '../../collaboration/joinLink'
import { PeerLink } from '../../collaboration/PeerLink'
import type { RoadmapDocument } from '../../document/roadmapDocument'
import { usePreferences } from '../../state/PreferencesContext'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { ErrorMessage } from '../common/fields'
import { CODE_PRIVACY_NOTE, CodeBox, CodeInput } from './CodeBox'
import { connectionErrorMessage } from './errorMessage'

type JoinStep = { kind: 'enterInvite' } | { kind: 'working' } | { kind: 'sendReply'; replyCode: string }

interface JoinDialogProps {
  /** An invite code from a join link the guest opened. */
  initialInviteCode?: string
  onJoined(session: GuestSession, document: RoadmapDocument): void
  onClose(): void
}

/** Guest side: paste the host's invite code, send back the reply code, then wait for the roadmap. */
export function JoinDialog({ initialInviteCode = '', onJoined, onClose }: JoinDialogProps) {
  const { preferences } = usePreferences()
  const [inviteCode, setInviteCode] = useState(initialInviteCode)
  const [step, setStep] = useState<JoinStep>({ kind: 'enterInvite' })
  const [error, setError] = useState<string | null>(null)

  const pendingLinkRef = useRef<PeerLink | null>(null)
  useEffect(() => () => pendingLinkRef.current?.close(), [])

  async function handleCreateReply(code: string) {
    setError(null)
    setStep({ kind: 'working' })
    try {
      const { link, replyCode } = await PeerLink.acceptInvite(connectionCodeFrom(code), iceServersFromPreferences(preferences))
      pendingLinkRef.current = link
      setStep({ kind: 'sendReply', replyCode })

      await link.waitUntilOpen()
      const session = new GuestSession(link, preferences.authorName)
      const document = await session.waitForWelcome()
      pendingLinkRef.current = null
      onJoined(session, document)
    } catch (caught) {
      pendingLinkRef.current?.close()
      pendingLinkRef.current = null
      setError(connectionErrorMessage(caught))
      setStep({ kind: 'enterInvite' })
    }
  }

  return (
    <Dialog title="Join a shared roadmap" onClose={onClose} wide>
      <div className="space-y-4 text-sm">
        {step.kind !== 'sendReply' && (
          <section className="space-y-1">
            <h3 className="font-semibold text-slate-700">
              {initialInviteCode ? '1. Check the invite you opened' : '1. Scan or paste the invite code you were sent'}
            </h3>
            <CodeInput
              value={inviteCode}
              onChange={setInviteCode}
              onScanned={(code) => void handleCreateReply(code)}
              placeholder="SPL1-…"
            />
            <Button variant="primary" onClick={() => handleCreateReply(inviteCode)} disabled={!inviteCode.trim() || step.kind === 'working'}>
              {step.kind === 'working' ? 'Working…' : 'Create reply code'}
            </Button>
          </section>
        )}

        {step.kind === 'sendReply' && (
          <section className="space-y-1">
            <h3 className="font-semibold text-slate-700">2. Show this reply to the host, or send them the code</h3>
            <CodeBox code={step.replyCode} qrLabel="Reply QR code" />
            <p className="text-slate-600">Waiting for the host to connect…</p>
          </section>
        )}

        <ErrorMessage message={error} />
        <p className="text-xs text-slate-500">{CODE_PRIVACY_NOTE}</p>
      </div>
    </Dialog>
  )
}
