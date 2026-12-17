import type { Roadmap } from '../../domain/types'
import { LANE_HEIGHT, placeMilestones } from './milestonePlacement'

interface MilestoneMarkersProps {
  roadmap: Roadmap
  height: number
  onSelect(milestoneId: string): void
}

/** Purely visual: a label and a thin line placed approximately by date. */
export function MilestoneMarkers({ roadmap, height, onSelect }: MilestoneMarkersProps) {
  return (
    <>
      {placeMilestones(roadmap).map(({ milestone, x, lane }) => (
        <div key={milestone.id}>
          <div
            className="pointer-events-none absolute top-0 z-20 w-0 border-l-2 border-dashed border-purple-500/60"
            style={{ left: x, height }}
          />
          <button
            type="button"
            className="absolute z-30 rounded-r bg-purple-600 px-1.5 py-0.5 text-xs whitespace-nowrap text-white shadow hover:bg-purple-700"
            style={{ left: x, top: lane * LANE_HEIGHT }}
            onClick={() => onSelect(milestone.id)}
            title={`${milestone.label} (${milestone.date})`}
          >
            {milestone.label}
          </button>
        </div>
      ))}
    </>
  )
}
