import { useEffect, useRef, useState } from 'react'
import { joinLink } from '../../collaboration/joinLink'
import { PeerLink } from '../../collaboration/PeerLink'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { ErrorMessage } from '../common/fields'
import { CODE_PRIVACY_NOTE, CodeBox, CodeInput } from './CodeBox'
import { connectionErrorMessage } from './errorMessage'

type InviteStep =
  | { kind: 'idle' }
  | { kind: 'creating' }
  | { kind: 'waitingForReply'; link: PeerLink; inviteCode: string }
  | { kind: 'connecting'; link: PeerLink }

interface ShareDialogProps {
  iceServers: RTCIceServer[]
  participants: string[]
  onGuestConnected(link: PeerLink): void
  onStopSharing(): void
  onClose(): void
}

/** Host side: invite people one at a time by exchanging an invite code and a reply code. */
export function ShareDialog({ iceServers, participants, onGuestConnected, onStopSharing, onClose }: ShareDialogProps) {
  const [step, setStep] = useState<InviteStep>({ kind: 'idle' })
  const [replyCode, setReplyCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  // Close a half-made connection if the dialog is closed before the guest connects.
  const pendingLinkRef = useRef<PeerLink | null>(null)
  useEffect(() => () => pendingLinkRef.current?.close(), [])

  async function handleCreateInvite() {
    setError(null)
    setNotice(null)
    setStep({ kind: 'creating' })
    try {
      const { link, inviteCode } = await PeerLink.createInvite(iceServers)
      pendingLinkRef.current = link
      setStep({ kind: 'waitingForReply', link, inviteCode })
    } catch (caught) {
      setError(connectionErrorMessage(caught))
      setStep({ kind: 'idle' })
    }
  }

  async function handleConnect(link: PeerLink, code: string) {
    setError(null)
    setStep({ kind: 'connecting', link })
    try {
      await link.acceptReply(code)
      await link.waitUntilOpen()
      pendingLinkRef.current = null
      onGuestConnected(link)
      setNotice('Connected. Invite someone else, or close this window.')
      setReplyCode('')
      setStep({ kind: 'idle' })
    } catch (caught) {
      setError(connectionErrorMessage(caught))
      setStep({ kind: 'waitingForReply', link, inviteCode: '' })
    }
  }

  return (
    <Dialog title="Share live" onClose={onClose} wide>
      <div className="space-y-4 text-sm">
        <p className="text-slate-600">
          People you invite see this roadmap and can edit it with you in real time. Data goes directly between browsers;
          your copy is the main one and is saved here.
        </p>

        {participants.length > 1 && (
          <div className="rounded bg-green-50 p-3 text-green-800">
            <p className="font-medium">In this session: {participants.join(', ')}</p>
            <Button variant="ghost" onClick={onStopSharing} className="mt-1">
              Stop sharing
            </Button>
          </div>
        )}

        {notice && <p className="rounded bg-slate-100 p-2 text-slate-700">{notice}</p>}

        {(step.kind === 'idle' || step.kind === 'creating') && (
          <Button variant="primary" onClick={handleCreateInvite} disabled={step.kind === 'creating'}>
            {step.kind === 'creating' ? 'Creating invite…' : 'Create an invite code'}
          </Button>
        )}

        {step.kind === 'waitingForReply' && (
          <>
            {step.inviteCode && (
              <section className="space-y-1">
                <h3 className="font-semibold text-slate-700">1. Have the person joining scan this, or send them the code</h3>
                <CodeBox code={step.inviteCode} qrValue={joinLink(step.inviteCode)} qrLabel="Invite QR code" />
              </section>
            )}
            <section className="space-y-1">
              <h3 className="font-semibold text-slate-700">2. Scan or paste the reply they show you</h3>
              <CodeInput
                value={replyCode}
                onChange={setReplyCode}
                onScanned={(code) => void handleConnect(step.link, code)}
                placeholder="SPL1-…"
              />
              <Button variant="primary" onClick={() => handleConnect(step.link, replyCode)} disabled={!replyCode.trim()}>
                Connect
              </Button>
            </section>
          </>
        )}

        {step.kind === 'connecting' && <p className="text-slate-600">Connecting…</p>}

        <ErrorMessage message={error} />
        <p className="text-xs text-slate-500">{CODE_PRIVACY_NOTE}</p>
      </div>
    </Dialog>
  )
}
