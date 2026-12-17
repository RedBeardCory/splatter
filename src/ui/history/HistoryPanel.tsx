import { canRedo, canUndo, type HistoryEntryKind } from '../../history/history'
import { useWorkspace, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'

/** Badges for entries that are not ordinary edits. Edits are nearly every entry, so they get none. */
const KIND_LABELS: Record<HistoryEntryKind, string | null> = {
  edit: null,
  undo: 'Undo',
  redo: 'Redo',
  merge: 'Merge',
}

/** The audit log of the active branch, newest first. */
export function HistoryPanel() {
  const { activeBranch } = useWorkspace()
  const { undo, redo } = useWorkspaceActions()
  const { history } = activeBranch
  const entries = [...history.entries].reverse()

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <Button onClick={undo} disabled={!canUndo(history)}>
          Undo
        </Button>
        <Button onClick={redo} disabled={!canRedo(history)}>
          Redo
        </Button>
      </div>
      <p className="text-xs text-slate-500">History of the "{activeBranch.name}" branch.</p>
      {entries.length === 0 && <p className="text-sm text-slate-500">No changes yet.</p>}
      <ol className="space-y-2">
        {entries.map((entry) => (
          <li key={entry.id} className="rounded border border-slate-200 p-2 text-sm">
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
              <span>{new Date(entry.timestamp).toLocaleString()}</span>
              {KIND_LABELS[entry.kind] && <span className="rounded bg-slate-100 px-1.5">{KIND_LABELS[entry.kind]}</span>}
            </div>
            <p className="text-slate-800">{entry.description}</p>
            <p className="text-xs text-slate-500">
              by {entry.author} · {entry.changes.length} {entry.changes.length === 1 ? 'item' : 'items'} changed
            </p>
          </li>
        ))}
      </ol>
    </div>
  )
}
