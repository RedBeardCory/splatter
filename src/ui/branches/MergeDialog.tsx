import { useMemo, useState } from 'react'
import { resolveConflicts, type ConflictChoice } from '../../branching/merge'
import { findOrphans } from '../../domain/integrity'
import { getMainBranch } from '../../document/roadmapDocument'
import { diffRoadmaps } from '../../history/changes'
import { useWorkspace, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { Dialog } from '../common/Dialog'
import { ConflictList } from './ConflictList'

interface MergeDialogProps {
  branchId: string
  onClose(): void
}

/** Shows what committing a branch will do, lets the user resolve conflicts, then commits. */
export function MergeDialog({ branchId, onClose }: MergeDialogProps) {
  const { document } = useWorkspace()
  const { previewMerge, commitBranch } = useWorkspaceActions()
  const branch = document.branches[branchId]

  const result = useMemo(() => previewMerge(branchId), [previewMerge, branchId])
  const [choices, setChoices] = useState<Record<string, ConflictChoice>>({})
  const [keepBranch, setKeepBranch] = useState(false)

  const mainRoadmap = getMainBranch(document).roadmap
  const resolved = resolveConflicts(result, choices)
  const changeCount = diffRoadmaps(mainRoadmap, resolved).length
  const orphans = findOrphans(result.merged)

  const canCommit = changeCount > 0 || result.conflicts.length > 0

  function handleCommit() {
    commitBranch(branchId, result, choices, keepBranch)
    onClose()
  }

  return (
    <Dialog title={`Commit "${branch.name}" to main`} onClose={onClose} wide>
      <div className="space-y-4">
        <p className="text-sm text-slate-700">{mergeSummary(changeCount, result.conflicts.length > 0)}</p>

        {result.conflicts.length > 0 && (
          <ConflictList
            conflicts={result.conflicts}
            choices={choices}
            onChoose={(key, choice) => setChoices({ ...choices, [key]: choice })}
          />
        )}

        {orphans.length > 0 && (
          <div className="rounded bg-amber-50 p-3 text-sm text-amber-800">
            <p className="font-medium">These items will be removed because their parent was deleted:</p>
            <ul className="list-disc pl-5">
              {orphans.map((orphan) => (
                <li key={orphan.id}>{orphan.name}</li>
              ))}
            </ul>
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" checked={keepBranch} onChange={(event) => setKeepBranch(event.target.checked)} />
          Keep the branch after committing (it will restart from the new main)
        </label>

        <div className="flex justify-end gap-2">
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={handleCommit} disabled={!canCommit}>
            Commit to main
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

function mergeSummary(changeCount: number, hasConflicts: boolean): string {
  const items = `${changeCount} ${changeCount === 1 ? 'item' : 'items'}`
  if (hasConflicts) return `With the choices below, ${items} on main will change.`
  if (changeCount === 0) return 'Main already matches this branch. There is nothing to commit.'
  return `${items} on main will change.`
}
