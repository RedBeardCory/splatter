import { SidePanel } from '../common/SidePanel'
import { HistoryPanel } from '../history/HistoryPanel'
import type { PanelState } from '../roadmap/panelState'
import { ActivityForm } from './ActivityForm'
import { CapacityForm } from './CapacityForm'
import { EpicForm } from './EpicForm'
import { FeatureForm } from './FeatureForm'
import { MilestoneForm } from './MilestoneForm'
import { SettingsPanel } from './SettingsPanel'
import { TeamsPanel } from './TeamsPanel'

interface PanelHostProps {
  panel: PanelState
  onClose(): void
  onOpenPanel(panel: PanelState): void
}

/** Shows the side panel that matches the current panel state. */
export function PanelHost({ panel, onClose, onOpenPanel }: PanelHostProps) {
  return (
    <SidePanel title={panelTitle(panel)} onClose={onClose}>
      <PanelContent panel={panel} onClose={onClose} onOpenPanel={onOpenPanel} />
    </SidePanel>
  )
}

function PanelContent({ panel, onClose, onOpenPanel }: PanelHostProps) {
  switch (panel.kind) {
    case 'epic':
      return <EpicForm key={panel.epicId ?? "new"} epicId={panel.epicId} onDone={onClose} onOpenPanel={onOpenPanel} />
    case 'feature':
      return (
        <FeatureForm
          key={panel.featureId ?? `new-${panel.epicId}`}
          featureId={panel.featureId}
          epicId={panel.epicId}
          onDone={onClose}
          onOpenPanel={onOpenPanel}
        />
      )
    case 'activity':
      return <ActivityForm key={panel.activityId} activityId={panel.activityId} onDone={onClose} />
    case 'newActivity':
      return <ActivityForm key={JSON.stringify(panel.draft)} activityId={null} draft={panel.draft} onDone={onClose} />
    case 'teams':
      return <TeamsPanel />
    case 'capacity':
      return <CapacityForm key={`${panel.teamId}-${panel.chunk}`} teamId={panel.teamId} chunk={panel.chunk} onDone={onClose} />
    case 'milestone':
      return <MilestoneForm key={panel.milestoneId ?? "new"} milestoneId={panel.milestoneId} onDone={onClose} />
    case 'settings':
      return <SettingsPanel />
    case 'history':
      return <HistoryPanel />
  }
}

function panelTitle(panel: PanelState): string {
  switch (panel.kind) {
    case 'epic':
      return panel.epicId ? 'Edit epic' : 'New epic'
    case 'feature':
      return panel.featureId ? 'Edit feature' : 'New feature'
    case 'activity':
      return 'Edit activity'
    case 'newActivity':
      return 'New activity'
    case 'teams':
      return 'Teams'
    case 'capacity':
      return 'Sprint capacity'
    case 'milestone':
      return panel.milestoneId ? 'Edit milestone' : 'New milestone'
    case 'settings':
      return 'Roadmap settings'
    case 'history':
      return 'History'
  }
}
