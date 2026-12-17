import { canRedo, canUndo, lastRedoableEntry, lastUndoableEntry } from '../../history/history'
import { useWorkspace, useWorkspaceActions } from '../../state/WorkspaceContext'
import { Button } from '../common/Button'
import { SelectInput } from '../common/fields'
import type { PanelState } from './panelState'
import type { ReactNode } from 'react'
import type { Grouping } from '../../persistence/preferences'

interface RoadmapToolbarProps {
  teamFilter: string | null
  onTeamFilterChange(teamId: string | null): void
  grouping: Grouping
  onGroupingChange(grouping: Grouping): void
  onOpenPanel(panel: PanelState): void
  onClose(): void
  /** Extra controls from other parts of the app, e.g. branches and sharing. */
  children?: ReactNode
}

const ALL_TEAMS = ''

const GROUPING_OPTIONS: { value: Grouping; label: string }[] = [
  { value: 'epic', label: 'Epic' },
  { value: 'team', label: 'Team' },
]

export function RoadmapToolbar({
  teamFilter,
  onTeamFilterChange,
  grouping,
  onGroupingChange,
  onOpenPanel,
  onClose,
  children,
}: RoadmapToolbarProps) {
  const { roadmap, activeBranch } = useWorkspace()
  const { undo, redo } = useWorkspaceActions()
  const { history } = activeBranch

  const teamOptions = [
    { value: ALL_TEAMS, label: 'All teams' },
    ...Object.values(roadmap.teams).map((team) => ({ value: team.id, label: team.name })),
  ]

  return (
    <header className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-2">
      <Button variant="ghost" onClick={onClose} title="Back to all roadmaps">
        ←
      </Button>
      <h1 className="mr-2 font-semibold text-slate-800">{roadmap.settings.name}</h1>
      {children}

      <div className="mx-2 h-6 w-px bg-slate-300" />
      <Button
        onClick={() =>
          onOpenPanel({ kind: 'newActivity', draft: { epicId: null, featureId: null, startChunk: 0, chunkSpan: 1 } })
        }
      >
        + Activity
      </Button>
      <Button onClick={() => onOpenPanel({ kind: 'epic', epicId: null })}>+ Epic</Button>
      <Button onClick={() => onOpenPanel({ kind: 'milestone', milestoneId: null })}>+ Milestone</Button>
      <Button onClick={() => onOpenPanel({ kind: 'teams' })}>Teams</Button>
      <div role="group" aria-label="Group by" className="flex items-center gap-1 text-sm text-slate-600">
        Group by
        <div className="flex overflow-hidden rounded border border-slate-300">
          {GROUPING_OPTIONS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={grouping === option.value}
              onClick={() => onGroupingChange(option.value)}
              className={`px-2.5 py-1.5 text-sm font-medium ${
                grouping === option.value ? 'bg-indigo-600 text-white' : 'bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="w-36">
        <SelectInput
          value={teamFilter ?? ALL_TEAMS}
          options={teamOptions}
          onChange={(value) => onTeamFilterChange(value === ALL_TEAMS ? null : value)}
        />
      </div>

      <div className="mx-2 h-6 w-px bg-slate-300" />
      <Button onClick={undo} disabled={!canUndo(history)} title={`Undo ${lastUndoableEntry(history)?.description ?? ''}`}>
        ↶ Undo
      </Button>
      <Button onClick={redo} disabled={!canRedo(history)} title={`Redo ${lastRedoableEntry(history)?.description ?? ''}`}>
        ↷ Redo
      </Button>
      <Button onClick={() => onOpenPanel({ kind: 'history' })}>History</Button>
      <Button onClick={() => onOpenPanel({ kind: 'settings' })}>Settings</Button>
    </header>
  )
}
