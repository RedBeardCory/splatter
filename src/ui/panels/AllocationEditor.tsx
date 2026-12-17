import { useState } from 'react'
import { getActivityAllocation, sum } from '../../domain/allocation'
import { resetToEvenAllocation, setManualAllocation } from '../../domain/operations/activities'
import { sprintLabel } from '../../domain/timelineScale'
import type { Activity } from '../../domain/types'
import { useRoadmap, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { ErrorMessage } from '../common/fields'

/** Lets the user override how the activity's points are spread across its sprints, including leaving some out. */
export function AllocationEditor({ activity }: { activity: Activity }) {
  const { settings } = useRoadmap()
  const { perform } = useWorkspaceActions()
  const [values, setValues] = useState(getActivityAllocation(activity))
  const [error, setError] = useState<string | null>(null)

  const allocated = sum(values.map((value) => (Number.isFinite(value) ? value : 0)))
  const shortfall = activity.totalPoints - allocated

  function updateValue(index: number, value: number) {
    setValues(values.map((current, i) => (i === index ? value : current)))
  }

  function handleApply() {
    setError(perform(`Changed point split of "${activity.name}"`, (r) => setManualAllocation(r, activity.id, values)))
  }

  function handleReset() {
    perform(`Reset point split of "${activity.name}"`, (r) => resetToEvenAllocation(r, activity.id))
  }

  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-slate-700">Points per sprint</h3>
      <p className="text-xs text-slate-500">
        {activity.manualAllocation ? 'Custom split.' : 'Split evenly.'} {allocated} of {activity.totalPoints} points allocated.
      </p>
      <div className="grid grid-cols-3 gap-2">
        {values.map((value, index) => (
          <label key={index} className="text-xs text-slate-600">
            {sprintLabel(activity.startChunk + index, settings)}
            <input
              type="number"
              min={0}
              value={Number.isFinite(value) ? value : ''}
              onChange={(event) => updateValue(index, event.target.valueAsNumber)}
              className="mt-0.5 w-full rounded border border-slate-300 px-2 py-1 text-sm"
            />
          </label>
        ))}
      </div>
      {shortfall > 0 && (
        <p role="alert" className="rounded bg-amber-50 px-2 py-1 text-xs text-amber-800">
          ⚠ {shortfall} of {activity.totalPoints} points are not allocated to a sprint. You can still apply this split; the
          activity will be flagged on the roadmap.
        </p>
      )}
      {shortfall < 0 && (
        <p className="text-xs text-slate-500">This split adds up to more than the total, so the total will rise to {allocated}.</p>
      )}
      <ErrorMessage message={error} />
      <div className="flex gap-2">
        <Button onClick={handleApply}>Apply split</Button>
        {activity.manualAllocation && (
          <Button variant="ghost" onClick={handleReset}>
            Reset to even split
          </Button>
        )}
      </div>
    </section>
  )
}
