import { useState, type ReactNode } from 'react'
import { BranchControls } from '../branches/BranchControls'
import { ExportButton } from './ExportButton'
import { PanelHost } from '../panels/PanelHost'
import type { PanelState } from './panelState'
import { RoadmapGrid } from './RoadmapGrid'
import { RoadmapToolbar } from './RoadmapToolbar'
import { useUndoRedoShortcuts } from './useUndoRedoShortcuts'
import { usePreferences } from '../../state/PreferencesContext'

interface RoadmapScreenProps {
  onClose(): void
  /** False for guests in a live session: only the host forks and commits branches. */
  canManageBranches?: boolean
  /** Extra toolbar controls, e.g. sharing for the owner or connection status for a guest. */
  toolbarExtras: ReactNode
}

export function RoadmapScreen({ onClose, canManageBranches = true, toolbarExtras }: RoadmapScreenProps) {
  const [panel, setPanel] = useState<PanelState | null>(null)
  const [teamFilter, setTeamFilter] = useState<string | null>(null)
  const { preferences, updatePreferences } = usePreferences()
  const grouping = preferences.roadmapGrouping
  useUndoRedoShortcuts()

  return (
    <div className="flex h-screen flex-col">
      <RoadmapToolbar
        teamFilter={teamFilter}
        onTeamFilterChange={setTeamFilter}
        grouping={grouping}
        onGroupingChange={(roadmapGrouping) => updatePreferences({ roadmapGrouping })}
        onOpenPanel={setPanel}
        onClose={onClose}
      >
        <BranchControls canManage={canManageBranches} />
        <ExportButton />
        {toolbarExtras}
      </RoadmapToolbar>
      <div className="flex min-h-0 flex-1">
        <RoadmapGrid
          teamFilter={teamFilter}
          grouping={grouping}
          pendingDraft={panel?.kind === 'newActivity' ? panel.draft : null}
          onOpenPanel={setPanel}
        />
        {panel && <PanelHost panel={panel} onClose={() => setPanel(null)} onOpenPanel={setPanel} />}
      </div>
    </div>
  )
}
