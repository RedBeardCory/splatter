import { useState, type FormEvent } from 'react'
import { teamUtilisationForChunk } from '../../domain/capacity'
import { setCapacityOverride } from '../../domain/operations/teams'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { Field, NumberInput } from '../common/fields'
import { InfoTip } from '../common/InfoTip'
import { CAPACITY_HELP } from '../common/options'
import { sprintLabel } from '../../domain/timelineScale'

/** Changes one team's capacity for a single sprint, e.g. for holidays. */
export function CapacityForm({ teamId, chunk, onDone }: { teamId: string; chunk: number; onDone(): void }) {
  const roadmap = useRoadmap()
  const { perform } = useWorkspaceActions()
  const team = roadmap.teams[teamId]
  const sprint = sprintLabel(chunk, roadmap.settings)
  const [capacity, setCapacity] = useState(team ? teamUtilisationForChunk(roadmap, team, chunk).capacity : 0)

  if (!team) return <p className="text-sm text-slate-500">This team no longer exists.</p>

  const { assigned } = teamUtilisationForChunk(roadmap, team, chunk)
  const hasOverride = chunk in team.capacityOverrides
  const description = `${team.name} capacity in ${sprint}`

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    perform(`Set ${description} to ${capacity}`, (r) => setCapacityOverride(r, teamId, chunk, capacity))
    onDone()
  }

  function handleUseDefault() {
    perform(`Reset ${description} to default`, (r) => setCapacityOverride(r, teamId, chunk, null))
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <p className="text-sm text-slate-600">
        {assigned} points are assigned to {team.name} in {sprint}. The team's default capacity is{' '}
        {team.defaultCapacity}.
      </p>
      <Field label={`Capacity for ${sprint}`} hint={<InfoTip text={CAPACITY_HELP} />}>
        <NumberInput value={capacity} onChange={setCapacity} />
      </Field>
      <div className="flex gap-2">
        <Button type="submit" variant="primary">
          Save
        </Button>
        {hasOverride && <Button onClick={handleUseDefault}>Use default</Button>}
      </div>
    </form>
  )
}
