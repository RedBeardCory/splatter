import { useState, type FormEvent } from 'react'
import {
  addActivity,
  deleteActivity,
  placeActivity,
  updateActivityDetails,
  type ActivityPlacement,
} from '../../domain/operations/activities'
import { resolveCategory, type ActivityCategory, type CategoryChoice } from '../../domain/operations/categories'
import { randomActivityColor } from '../../domain/activityColors'
import type { Roadmap } from '../../domain/types'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { ErrorMessage, Field, NumberInput, SelectInput, TextInput } from '../common/fields'
import { nextEpicColor } from '../common/options'
import { lastUsedChunk } from '../roadmap/layout'
import { sprintLabel, sprintsPerMonth } from '../../domain/timelineScale'
import type { NewActivityDraft } from '../roadmap/panelState'
import { AllocationEditor } from './AllocationEditor'
import { DependencyEditor } from './DependencyEditor'
import { FormActions } from './FormActions'

interface ActivityFormProps {
  /** Null to create a new activity, starting from the draft. */
  activityId: string | null
  draft?: NewActivityDraft
  onDone(): void
}

export function ActivityForm({ activityId, draft, onDone }: ActivityFormProps) {
  const roadmap = useRoadmap()
  const existing = activityId ? roadmap.activities[activityId] : undefined

  if (activityId && !existing) return <p className="text-sm text-slate-500">This activity no longer exists.</p>
  if (Object.keys(roadmap.teams).length === 0) {
    return <p className="text-sm text-slate-600">Add a team first. Every activity is assigned to a team.</p>
  }

  return (
    <div className="space-y-6">
      <ActivityDetailsForm key={existing?.id ?? 'new'} roadmap={roadmap} activityId={activityId} draft={draft} onDone={onDone} />
      {existing && (
        <>
          <AllocationEditor key={`${existing.id}-${existing.chunkSpan}-${existing.totalPoints}`} activity={existing} />
          <DependencyEditor activity={existing} />
        </>
      )}
    </div>
  )
}

/** Select values that are not entity ids. */
const NONE = ''
const NEW = '__new__'

interface CategoryFields {
  epic: string
  newEpicName: string
  feature: string
  newFeatureName: string
}

function toChoice(value: string, newName: string): CategoryChoice {
  if (value === NONE) return { kind: 'none' }
  if (value === NEW) return { kind: 'new', name: newName }
  return { kind: 'existing', id: value }
}

/** The feature to preselect when an epic is picked: a new one if the epic has none yet. */
function defaultFeatureFor(roadmap: Roadmap, epic: string): string {
  if (epic === NONE) return NONE
  if (epic === NEW) return NEW
  return Object.values(roadmap.features).some((feature) => feature.epicId === epic) ? NONE : NEW
}

interface ActivityDetailsFormProps extends ActivityFormProps {
  roadmap: Roadmap
}

function ActivityDetailsForm({ roadmap, activityId, draft, onDone }: ActivityDetailsFormProps) {
  const { perform } = useWorkspaceActions()
  const existing = activityId ? roadmap.activities[activityId] : undefined
  const firstTeamId = Object.keys(roadmap.teams)[0]

  const startFeatureId = existing ? existing.featureId : (draft?.featureId ?? null)
  const startFeature = startFeatureId ? roadmap.features[startFeatureId] : undefined
  const startEpicId = startFeature?.epicId ?? (existing ? null : (draft?.epicId ?? null))
  const startEpic = startEpicId && roadmap.epics[startEpicId] ? startEpicId : NONE

  const [name, setName] = useState(existing?.name ?? '')
  const [color, setColor] = useState(() => existing?.color ?? randomActivityColor())
  const draftTeamId = draft?.teamId && roadmap.teams[draft.teamId] ? draft.teamId : null
  const [teamId, setTeamId] = useState(existing?.teamId ?? draftTeamId ?? firstTeamId)
  const [category, setCategory] = useState<CategoryFields>({
    epic: startEpic,
    newEpicName: '',
    feature: startFeature ? startFeature.id : defaultFeatureFor(roadmap, startEpic),
    newFeatureName: '',
  })
  const [placement, setPlacement] = useState<ActivityPlacement>({
    startChunk: existing?.startChunk ?? draft?.startChunk ?? 0,
    chunkSpan: existing?.chunkSpan ?? draft?.chunkSpan ?? 1,
    totalPoints: existing?.totalPoints ?? 0,
  })
  const [error, setError] = useState<string | null>(null)

  const epicOptions = [
    { value: NONE, label: 'None' },
    ...Object.values(roadmap.epics).map((epic) => ({ value: epic.id, label: epic.name })),
    { value: NEW, label: '+ New epic…' },
  ]
  const featureOptions = [
    { value: NONE, label: 'Choose a feature…' },
    ...Object.values(roadmap.features)
      .filter((feature) => feature.epicId === category.epic)
      .map((feature) => ({ value: feature.id, label: feature.name })),
    { value: NEW, label: '+ New feature…' },
  ]
  // Offer every sprint up to two years past the last one in use.
  const sprintCount = Math.max(lastUsedChunk(roadmap), placement.startChunk) + 1 + 24 * sprintsPerMonth(roadmap.settings.sprintLength)
  const sprintOptions = Array.from({ length: sprintCount }, (_, chunk) => ({
    value: String(chunk),
    label: sprintLabel(chunk, roadmap.settings),
  }))
  const teamOptions = Object.values(roadmap.teams).map((team) => ({ value: team.id, label: team.name }))
  const resetsAllocation =
    existing?.manualAllocation &&
    (placement.chunkSpan !== existing.chunkSpan || placement.totalPoints !== existing.totalPoints)

  function chooseEpic(epic: string) {
    setCategory({ ...category, epic, feature: defaultFeatureFor(roadmap, epic) })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const activityCategory: ActivityCategory = {
      epic: toChoice(category.epic, category.newEpicName),
      newEpicColor: nextEpicColor(roadmap),
      feature: toChoice(category.feature, category.newFeatureName),
    }
    const result = perform(existing ? `Updated activity "${name}"` : `Added activity "${name}"`, (r) => {
      const resolved = resolveCategory(r, activityCategory)
      const details = { name, teamId, color, featureId: resolved.featureId }
      return existing
        ? placeActivity(updateActivityDetails(resolved.roadmap, existing.id, details), existing.id, placement)
        : addActivity(resolved.roadmap, details, placement)
    })
    setError(result)
    if (!result) onDone()
  }

  function handleDelete() {
    if (!existing || !window.confirm(`Delete "${existing.name}"?`)) return
    perform(`Deleted activity "${existing.name}"`, (r) => deleteActivity(r, existing.id))
    onDone()
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="Name">
        <TextInput value={name} onChange={setName} autoFocus />
      </Field>
      <Field label="Epic">
        <SelectInput value={category.epic} options={epicOptions} onChange={chooseEpic} />
      </Field>
      {category.epic === NEW && (
        <Field label="New epic name">
          <TextInput value={category.newEpicName} onChange={(newEpicName) => setCategory({ ...category, newEpicName })} />
        </Field>
      )}
      {category.epic !== NONE && (
        <Field label="Feature">
          <SelectInput
            value={category.feature}
            options={category.epic === NEW ? featureOptions.filter((option) => option.value === NEW) : featureOptions}
            onChange={(feature) => setCategory({ ...category, feature })}
          />
        </Field>
      )}
      {category.epic !== NONE && category.feature === NEW && (
        <Field label="New feature name">
          <TextInput
            value={category.newFeatureName}
            onChange={(newFeatureName) => setCategory({ ...category, newFeatureName })}
          />
        </Field>
      )}
      <Field label="Team">
        <SelectInput value={teamId} options={teamOptions} onChange={setTeamId} />
      </Field>
      <div className="flex items-end gap-2">
        <Field label="Colour">
          <input type="color" value={color} onChange={(event) => setColor(event.target.value)} className="h-8 w-16" />
        </Field>
        <Button variant="ghost" onClick={() => setColor(randomActivityColor())}>
          Random colour
        </Button>
      </div>
      <Field label="Start sprint">
        <SelectInput
          value={String(placement.startChunk)}
          options={sprintOptions}
          onChange={(value) => setPlacement({ ...placement, startChunk: Number(value) })}
        />
      </Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Sprints">
          <NumberInput min={1} value={placement.chunkSpan} onChange={(chunkSpan) => setPlacement({ ...placement, chunkSpan })} />
        </Field>
        <Field label="Points">
          <NumberInput value={placement.totalPoints} onChange={(totalPoints) => setPlacement({ ...placement, totalPoints })} />
        </Field>
      </div>
      {resetsAllocation && (
        <p className="text-xs text-amber-700">Saving will replace the custom split with an even split.</p>
      )}
      <ErrorMessage message={error} />
      <FormActions isNew={!existing} onDelete={handleDelete} />
    </form>
  )
}
