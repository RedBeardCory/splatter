import { useState, type FormEvent } from 'react'
import { DEFAULT_PREFERENCES } from '../../persistence/preferences'
import { usePreferences } from '../../state/PreferencesContext'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { Field, TextInput } from '../common/fields'
import { InfoTip } from '../common/InfoTip'

export function PreferencesDialog({ onClose }: { onClose(): void }) {
  const { preferences, updatePreferences } = usePreferences()
  const [draft, setDraft] = useState(preferences)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    updatePreferences({ ...draft, authorName: draft.authorName.trim() || preferences.authorName })
    onClose()
  }

  return (
    <Dialog title="Preferences" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <Field label="Your name">
          <TextInput value={draft.authorName} onChange={(authorName) => setDraft({ ...draft, authorName })} />
        </Field>

        <h3 className="pt-2 text-sm font-semibold text-slate-700">Peer-to-peer connections</h3>
        <Field
          label="STUN server"
          hint={
            <InfoTip text="Helps browsers on different networks find each other. It sees IP addresses and connection times, never roadmap data. Leave empty to only connect on the same network." />
          }
        >
          <TextInput value={draft.stunUrl} onChange={(stunUrl) => setDraft({ ...draft, stunUrl })} placeholder="stun:host:port" />
        </Field>
        <button
          type="button"
          className="text-xs text-indigo-600 hover:underline"
          onClick={() => setDraft({ ...draft, stunUrl: DEFAULT_PREFERENCES.stunUrl })}
        >
          Use default ({DEFAULT_PREFERENCES.stunUrl})
        </button>
        <Field
          label="TURN server (optional)"
          hint={<InfoTip text="Only needed on very restrictive networks. A TURN server relays the encrypted traffic between peers." />}
        >
          <TextInput value={draft.turnUrl} onChange={(turnUrl) => setDraft({ ...draft, turnUrl })} placeholder="turn:host:port" />
        </Field>
        {draft.turnUrl && (
          <div className="grid grid-cols-2 gap-2">
            <Field label="TURN username">
              <TextInput value={draft.turnUsername} onChange={(turnUsername) => setDraft({ ...draft, turnUsername })} />
            </Field>
            <Field label="TURN password">
              <TextInput
                type="password"
                value={draft.turnCredential}
                onChange={(turnCredential) => setDraft({ ...draft, turnCredential })}
              />
            </Field>
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary">
            Save
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
