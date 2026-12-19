import type { RoadmapSummary } from '../../persistence/RoadmapRepository'
import { reloadToUpdate } from '../app/reloadToUpdate'
import { Button } from '../common/Button'

interface RoadmapListProps {
  roadmaps: RoadmapSummary[]
  onOpen(id: string): void
  onDelete(summary: RoadmapSummary): void
}

export function RoadmapList({ roadmaps, onOpen, onDelete }: RoadmapListProps) {
  if (roadmaps.length === 0) {
    return <p className="rounded-lg bg-white p-6 text-center text-sm text-slate-500 shadow">No roadmaps yet.</p>
  }

  return (
    <ul className="divide-y divide-slate-200 rounded-lg bg-white shadow">
      {roadmaps.map((summary) => (
        <li key={summary.id} className="flex items-center gap-3 px-4 py-3">
          <button type="button" className="flex-1 text-left" disabled={summary.damaged} onClick={() => onOpen(summary.id)}>
            <span className="block font-medium text-slate-800">{summary.name}</span>
            {summary.newerVersion ? (
              <span className="text-xs text-amber-700">Saved by a newer version of Splatter. Reload the app to update it and open this roadmap.</span>
            ) : summary.damaged ? (
              <span className="text-xs text-red-600">The saved data is damaged, so this roadmap cannot be opened.</span>
            ) : (
              <span className="text-xs text-slate-500">
                Updated {new Date(summary.updatedAt).toLocaleString()} · {summary.branchCount}{' '}
                {summary.branchCount === 1 ? 'branch' : 'branches'}
              </span>
            )}
          </button>
          {!summary.damaged && <Button onClick={() => onOpen(summary.id)}>Open</Button>}
          {summary.newerVersion ? (
            // Not offered for deletion: it is not damaged, only too new for this copy of the app.
            <Button onClick={() => void reloadToUpdate()}>Reload</Button>
          ) : (
            <Button variant="ghost" onClick={() => onDelete(summary)}>
              Delete
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
