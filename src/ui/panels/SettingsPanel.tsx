import { useState, type FormEvent } from 'react'
import { changeSprintLength, renameRoadmap, setStartMonth } from '../../domain/operations/settings'
import type { SprintLength } from '../../domain/types'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { ErrorMessage, Field, SelectInput, TextInput } from '../common/fields'
import { inputToYearMonth, yearMonthToInput } from '../common/yearMonthInput'
import { SPRINT_LENGTH_OPTIONS } from '../common/options'

export function SettingsPanel() {
  const roadmap = useRoadmap()
  const { perform } = useWorkspaceActions()
  const { settings } = roadmap

  const [name, setName] = useState(settings.name)
  const [startMonth, setStartMonthValue] = useState(yearMonthToInput(settings.startMonth))
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const yearMonth = inputToYearMonth(startMonth) ?? settings.startMonth
    setError(perform('Updated roadmap settings', (r) => setStartMonth(renameRoadmap(r, name), yearMonth)))
  }

  function handleSprintLengthChange(value: string) {
    const target = value as SprintLength
    const message =
      target === 'fortnightly'
        ? 'Switch to fortnightly sprints? Each pair of weeks is merged, adding their points and capacities together.'
        : 'Switch to weekly sprints? Each fortnight is split into two weeks, with points and capacities halved.'
    if (!window.confirm(message)) return
    perform(`Switched to ${target} sprints`, (r) => changeSprintLength(r, target))
  }

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-3">
        <Field label="Roadmap name">
          <TextInput value={name} onChange={setName} />
        </Field>
        <Field label="Starting month">
          <TextInput type="month" value={startMonth} onChange={setStartMonthValue} />
        </Field>
        <ErrorMessage message={error} />
        <Button type="submit" variant="primary">
          Save
        </Button>
      </form>
      <Field label="Sprint length">
        <SelectInput value={settings.sprintLength} options={SPRINT_LENGTH_OPTIONS} onChange={handleSprintLengthChange} />
      </Field>
    </div>
  )
}
