import { useState, type FormEvent } from 'react'
import { addMilestone, deleteMilestone, updateMilestone } from '../../domain/operations/milestones'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { ErrorMessage, Field, TextInput } from '../common/fields'
import { FormActions } from './FormActions'

export function MilestoneForm({ milestoneId, onDone }: { milestoneId: string | null; onDone(): void }) {
  const roadmap = useRoadmap()
  const { perform } = useWorkspaceActions()
  const existing = milestoneId ? roadmap.milestones[milestoneId] : undefined

  const [label, setLabel] = useState(existing?.label ?? '')
  const [date, setDate] = useState(existing?.date ?? '')
  const [error, setError] = useState<string | null>(null)

  if (milestoneId && !existing) return <p className="text-sm text-slate-500">This milestone no longer exists.</p>

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = existing
      ? perform(`Updated milestone "${label}"`, (r) => updateMilestone(r, existing.id, label, date))
      : perform(`Added milestone "${label}"`, (r) => addMilestone(r, label, date))
    setError(result)
    if (!result) onDone()
  }

  function handleDelete() {
    if (!existing) return
    perform(`Deleted milestone "${existing.label}"`, (r) => deleteMilestone(r, existing.id))
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-xs text-slate-500">
        Milestones are visual markers only. They are placed approximately by date on the month scale.
      </p>
      <Field label="Label">
        <TextInput value={label} onChange={setLabel} autoFocus />
      </Field>
      <Field label="Date">
        <TextInput type="date" value={date} onChange={setDate} />
      </Field>
      <ErrorMessage message={error} />
      <FormActions isNew={!existing} onDelete={handleDelete} />
    </form>
  )
}
