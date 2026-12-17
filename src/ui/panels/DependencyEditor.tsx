import { useState } from 'react'
import { isDependencyBroken } from '../../domain/dependencyRules'
import { addDependency, deleteDependency } from '../../domain/operations/dependencies'
import type { Activity } from '../../domain/types'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { ErrorMessage, SelectInput } from '../common/fields'

/** Lists the activities this one depends on, and lets the user add or remove them. */
export function DependencyEditor({ activity }: { activity: Activity }) {
  const roadmap = useRoadmap()
  const { perform } = useWorkspaceActions()
  const [predecessorId, setPredecessorId] = useState('')
  const [error, setError] = useState<string | null>(null)

  const dependencies = Object.values(roadmap.dependencies).filter((dependency) => dependency.successorId === activity.id)
  const candidateOptions = Object.values(roadmap.activities)
    .filter((candidate) => candidate.id !== activity.id)
    .map((candidate) => ({ value: candidate.id, label: candidate.name }))

  function handleAdd() {
    if (!predecessorId) return
    const predecessorName = roadmap.activities[predecessorId]?.name
    const result = perform(`"${activity.name}" now depends on "${predecessorName}"`, (r) =>
      addDependency(r, predecessorId, activity.id),
    )
    setError(result)
    if (!result) setPredecessorId('')
  }

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-700">Depends on</h3>
      {dependencies.length === 0 && <p className="text-xs text-slate-500">No dependencies.</p>}
      <ul className="space-y-1">
        {dependencies.map((dependency) => {
          const predecessor = roadmap.activities[dependency.predecessorId]
          const broken = isDependencyBroken(roadmap, dependency)
          return (
            <li key={dependency.id} className="flex items-center gap-2 text-sm">
              <span className={`flex-1 truncate ${broken ? 'text-red-700' : 'text-slate-700'}`}>
                {broken && '⚠ '}
                {predecessor?.name}
              </span>
              <button
                type="button"
                className="text-xs text-slate-500 hover:text-red-600"
                onClick={() =>
                  perform(`Removed dependency on "${predecessor?.name}"`, (r) => deleteDependency(r, dependency.id))
                }
              >
                Remove
              </button>
            </li>
          )
        })}
      </ul>
      {dependencies.some((dependency) => isDependencyBroken(roadmap, dependency)) && (
        <p className="text-xs text-red-700">This activity starts before a predecessor finishes.</p>
      )}
      <div className="flex gap-2">
        <div className="flex-1">
          <SelectInput
            value={predecessorId}
            options={[{ value: '', label: 'Choose an activity…' }, ...candidateOptions]}
            onChange={setPredecessorId}
          />
        </div>
        <Button onClick={handleAdd} disabled={!predecessorId}>
          Add
        </Button>
      </div>
      <ErrorMessage message={error} />
    </section>
  )
}
