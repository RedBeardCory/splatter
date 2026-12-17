import { useState, type FormEvent } from 'react'
import { addEpic, deleteEpic, updateEpic } from '../../domain/operations/epics'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { ErrorMessage, Field, TextInput } from '../common/fields'
import { nextEpicColor } from '../common/options'
import type { PanelState } from '../roadmap/panelState'
import { FormActions } from './FormActions'

interface EpicFormProps {
  epicId: string | null
  onDone(): void
  onOpenPanel(panel: PanelState): void
}

export function EpicForm({ epicId, onDone, onOpenPanel }: EpicFormProps) {
  const roadmap = useRoadmap()
  const { perform } = useWorkspaceActions()
  const existing = epicId ? roadmap.epics[epicId] : undefined

  const [name, setName] = useState(existing?.name ?? '')
  const [color, setColor] = useState(existing?.color ?? nextEpicColor(roadmap))
  const [error, setError] = useState<string | null>(null)

  if (epicId && !existing) return <p className="text-sm text-slate-500">This epic no longer exists.</p>

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = existing
      ? perform(`Updated epic "${name}"`, (r) => updateEpic(r, existing.id, name, color))
      : perform(`Added epic "${name}"`, (r) => addEpic(r, name, color))
    setError(result)
    if (!result) onDone()
  }

  function handleDelete() {
    if (!existing || !window.confirm(`Delete "${existing.name}" and all of its features and activities?`)) return
    perform(`Deleted epic "${existing.name}"`, (r) => deleteEpic(r, existing.id))
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="Name">
        <TextInput value={name} onChange={setName} autoFocus />
      </Field>
      <Field label="Colour">
        <input type="color" value={color} onChange={(event) => setColor(event.target.value)} className="h-8 w-16" />
      </Field>
      <ErrorMessage message={error} />
      <FormActions isNew={!existing} onDelete={handleDelete} />
      {existing && (
        <Button onClick={() => onOpenPanel({ kind: 'feature', featureId: null, epicId: existing.id })}>
          + Add feature
        </Button>
      )}
    </form>
  )
}
