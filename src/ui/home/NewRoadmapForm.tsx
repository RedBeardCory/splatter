import { useState, type FormEvent } from 'react'
import type { RoadmapSettings, SprintLength } from '../../domain/types'
import { Button } from '../common/Button'
import { Field, SelectInput, TextInput } from '../common/fields'
import { SPRINT_LENGTH_OPTIONS } from '../common/options'
import { currentYearMonth, inputToYearMonth, yearMonthToInput } from '../common/yearMonthInput'

export function NewRoadmapForm({ onCreate }: { onCreate(settings: RoadmapSettings): void }) {
  const [name, setName] = useState('')
  const [sprintLength, setSprintLength] = useState<SprintLength>('fortnightly')
  const [startMonth, setStartMonth] = useState(currentYearMonth())

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (name.trim()) onCreate({ name: name.trim(), sprintLength, startMonth })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-lg bg-white p-4 shadow">
      <h2 className="font-semibold text-slate-800">New roadmap</h2>
      <Field label="Name">
        <TextInput value={name} onChange={setName} placeholder="e.g. Platform 2027" />
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Sprint length">
          <SelectInput
            value={sprintLength}
            options={SPRINT_LENGTH_OPTIONS}
            onChange={(value) => setSprintLength(value as SprintLength)}
          />
        </Field>
        <Field label="Starting month">
          <TextInput
            type="month"
            value={yearMonthToInput(startMonth)}
            onChange={(value) => setStartMonth(inputToYearMonth(value) ?? startMonth)}
          />
        </Field>
      </div>
      <Button type="submit" variant="primary" disabled={!name.trim()}>
        Create roadmap
      </Button>
    </form>
  )
}
