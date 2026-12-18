import { teamUtilisationForChunk, type CapacityStatus } from '../../domain/capacity'
import type { Roadmap, Team } from '../../domain/types'
import { InfoTip } from '../common/InfoTip'
import { CAPACITY_HELP } from '../common/options'
import { CHUNK_WIDTH, LABEL_WIDTH, ROW_HEIGHT } from './layout'
import type { PanelState } from './panelState'

const STATUS_CLASSES: Record<CapacityStatus, string> = {
  green: 'bg-green-100 text-green-800',
  amber: 'bg-amber-100 text-amber-800',
  red: 'bg-red-200 text-red-800',
}

interface CapacitySectionProps {
  roadmap: Roadmap
  teams: Team[]
  chunkCount: number
  onOpenPanel(panel: PanelState): void
}

/** One row per team showing assigned / capacity for every sprint, coloured green, amber or red. */
export function CapacitySection({ roadmap, teams, chunkCount, onOpenPanel }: CapacitySectionProps) {
  return (
    <div className="sticky bottom-0 z-30 border-t-2 border-slate-300 bg-white">
      {teams.map((team) => (
        <CapacityRow key={team.id} roadmap={roadmap} team={team} chunkCount={chunkCount} onOpenPanel={onOpenPanel} />
      ))}
    </div>
  )
}

interface CapacityRowProps {
  roadmap: Roadmap
  team: Team
  chunkCount: number
  onOpenPanel(panel: PanelState): void
}

/** A team's assigned / capacity for every sprint. Also shown at the end of the team's section when grouped by team. */
export function CapacityRow({ roadmap, team, chunkCount, onOpenPanel }: CapacityRowProps) {
  const chunks = Array.from({ length: chunkCount }, (_, index) => index)
  return (
    <div className="flex border-b border-slate-100 bg-white" style={{ height: ROW_HEIGHT }}>
      <div
        data-row-label
        className="sticky left-0 z-20 flex shrink-0 items-center gap-2 border-r border-slate-200 bg-white px-3 text-sm"
        style={{ width: LABEL_WIDTH }}
      >
        <button
          type="button"
          className="truncate font-medium text-slate-700 hover:underline"
          onClick={() => onOpenPanel({ kind: 'teams' })}
        >
          {team.name}
        </button>
        <span className="text-xs text-slate-500">capacity</span>
        <InfoTip text={CAPACITY_HELP} />
      </div>
      {chunks.map((chunk) => {
        const utilisation = teamUtilisationForChunk(roadmap, team, chunk)
        const isOverride = chunk in team.capacityOverrides
        return (
          <button
            key={chunk}
            type="button"
            onClick={() => onOpenPanel({ kind: 'capacity', teamId: team.id, chunk })}
            className={`m-0.5 shrink-0 rounded text-xs font-medium ${STATUS_CLASSES[utilisation.status]} ${
              isOverride ? 'ring-1 ring-slate-400' : ''
            }`}
            style={{ width: CHUNK_WIDTH - 4 }}
            title={`${team.name}: ${utilisation.assigned} of ${utilisation.capacity} points${isOverride ? ' (custom capacity)' : ''}`}
          >
            {utilisation.assigned} / {utilisation.capacity}
          </button>
        )
      })}
    </div>
  )
}
