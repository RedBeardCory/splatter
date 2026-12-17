import { useState, type FormEvent } from 'react'
import { useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { Field, TextInput } from '../common/fields'

export function ForkDialog({ onClose }: { onClose(): void }) {
  const { forkBranch } = useWorkspaceActions()
  const [name, setName] = useState('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    forkBranch(name)
    onClose()
  }

  return (
    <Dialog title="Fork main" onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-3">
        <p className="text-sm text-slate-600">
          Creates an experimental copy of the main roadmap. Changes stay on the branch until you commit them back.
        </p>
        <Field label="Branch name">
          <TextInput value={name} onChange={setName} placeholder="e.g. Hire two more devs" autoFocus />
        </Field>
        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!name.trim()}>
            Fork
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
