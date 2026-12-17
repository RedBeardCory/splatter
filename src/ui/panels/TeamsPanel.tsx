import { useState, type FormEvent } from 'react'
import { addTeam, deleteTeam, updateTeam } from '../../domain/operations/teams'
import type { Team } from '../../domain/types'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { ErrorMessage, Field, NumberInput, TextInput } from '../common/fields'
import { InfoTip } from '../common/InfoTip'
import { CAPACITY_HELP } from '../common/options'

export function TeamsPanel() {
  const roadmap = useRoadmap()

  return (
    <div className="space-y-6">
      <p className="text-xs text-slate-500">Click a sprint in a team's capacity row to change capacity for just that sprint.</p>
      {Object.values(roadmap.teams).map((team) => (
        <TeamEditor key={team.id} team={team} />
      ))}
      <NewTeamForm />
    </div>
  )
}

function TeamEditor({ team }: { team: Team }) {
  const { perform } = useWorkspaceActions()
  const [name, setName] = useState(team.name)
  const [capacity, setCapacity] = useState(team.defaultCapacity)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError(perform(`Updated team "${name}"`, (r) => updateTeam(r, team.id, name, capacity)))
  }

  function handleDelete() {
    if (!window.confirm(`Delete team "${team.name}"?`)) return
    setError(perform(`Deleted team "${team.name}"`, (r) => deleteTeam(r, team.id)))
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded border border-slate-200 p-3">
      <Field label="Team name">
        <TextInput value={name} onChange={setName} />
      </Field>
      <Field label="Capacity per sprint" hint={<InfoTip text={CAPACITY_HELP} />}>
        <NumberInput value={capacity} onChange={setCapacity} />
      </Field>
      <ErrorMessage message={error} />
      <div className="flex justify-between">
        <Button type="submit">Save</Button>
        <Button variant="ghost" onClick={handleDelete}>
          Delete
        </Button>
      </div>
    </form>
  )
}

function NewTeamForm() {
  const { perform } = useWorkspaceActions()
  const [name, setName] = useState('')
  const [capacity, setCapacity] = useState(20)
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const result = perform(`Added team "${name}"`, (r) => addTeam(r, name, capacity))
    setError(result)
    if (!result) setName('')
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded border border-dashed border-slate-300 p-3">
      <h3 className="text-sm font-semibold text-slate-700">New team</h3>
      <Field label="Team name">
        <TextInput value={name} onChange={setName} />
      </Field>
      <Field label="Capacity per sprint" hint={<InfoTip text={CAPACITY_HELP} />}>
        <NumberInput value={capacity} onChange={setCapacity} />
      </Field>
      <ErrorMessage message={error} />
      <Button type="submit" variant="primary">
        Add team
      </Button>
    </form>
  )
}
