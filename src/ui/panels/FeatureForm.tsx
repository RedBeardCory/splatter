import { useState, type FormEvent } from 'react'
import { addFeature, deleteFeature, updateFeature } from '../../domain/operations/features'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { ErrorMessage, Field, SelectInput, TextInput } from '../common/fields'
import type { PanelState } from '../roadmap/panelState'
import { FormActions } from './FormActions'

interface FeatureFormProps {
  featureId: string | null
  epicId: string
  onDone(): void
  onOpenPanel(panel: PanelState): void
}

export function FeatureForm({ featureId, epicId, onDone, onOpenPanel }: FeatureFormProps) {
  const roadmap = useRoadmap()
  const { perform } = useWorkspaceActions()
  const existing = featureId ? roadmap.features[featureId] : undefined

  const [name, setName] = useState(existing?.name ?? '')
  const [selectedEpicId, setSelectedEpicId] = useState(existing?.epicId ?? epicId)
  const [error, setError] = useState<string | null>(null)

  if (featureId && !existing) return <p className="text-sm text-slate-500">This feature no longer exists.</p>

  const epicOptions = Object.values(roadmap.epics).map((epic) => ({ value: epic.id, label: epic.name }))

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = existing
      ? perform(`Updated feature "${name}"`, (r) => updateFeature(r, existing.id, selectedEpicId, name))
      : perform(`Added feature "${name}"`, (r) => addFeature(r, selectedEpicId, name))
    setError(result)
    if (!result) onDone()
  }

  function handleDelete() {
    if (!existing || !window.confirm(`Delete "${existing.name}" and all of its activities?`)) return
    perform(`Deleted feature "${existing.name}"`, (r) => deleteFeature(r, existing.id))
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="Name">
        <TextInput value={name} onChange={setName} autoFocus />
      </Field>
      <Field label="Epic">
        <SelectInput value={selectedEpicId} options={epicOptions} onChange={setSelectedEpicId} />
      </Field>
      <ErrorMessage message={error} />
      <FormActions isNew={!existing} onDelete={handleDelete} />
      {existing && (
        <Button
          onClick={() =>
            onOpenPanel({
              kind: 'newActivity',
              draft: { epicId: existing.epicId, featureId: existing.id, startChunk: 0, chunkSpan: 1 },
            })
          }
        >
          + Add activity
        </Button>
      )}
    </form>
  )
}
