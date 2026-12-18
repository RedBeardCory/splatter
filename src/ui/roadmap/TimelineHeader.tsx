import { monthSpans, sprintLabel } from '../../domain/timelineScale'
import type { RoadmapSettings } from '../../domain/types'
import { CHUNK_WIDTH, LABEL_WIDTH } from './layout'

/** The two sticky header rows: months above sprint names. */
interface TimelineHeaderProps {
  settings: RoadmapSettings
  chunkCount: number
  /** Names the levels of the row labels, e.g. "Team / Activity". */
  rowsLabel: string
  /** For each over-capacity sprint, which teams are over, e.g. "Alpha: 12 of 10 points". */
  overallocatedChunks?: ReadonlyMap<number, string>
}

export function TimelineHeader({ settings, chunkCount, rowsLabel, overallocatedChunks }: TimelineHeaderProps) {
  const months = monthSpans(settings.startMonth, settings.sprintLength, chunkCount)
  const chunks = Array.from({ length: chunkCount }, (_, index) => index)

  return (
    <div className="sticky top-0 z-30 border-b border-slate-300 bg-white">
      <div className="flex h-7">
        <div className="sticky left-0 z-10 shrink-0 bg-white" style={{ width: LABEL_WIDTH }} />
        <div className="relative">
          {months.map((month) => (
            <div
              key={`${month.year}-${month.month}`}
              className="absolute top-0 flex h-7 items-center truncate border-l border-slate-300 px-2 text-xs font-semibold text-slate-600"
              style={{ left: month.start * CHUNK_WIDTH, width: (month.end - month.start) * CHUNK_WIDTH }}
            >
              {month.label}
            </div>
          ))}
        </div>
      </div>
      <div className="flex h-7">
        <div
          className="sticky left-0 z-10 flex shrink-0 items-center bg-white px-3 text-xs font-semibold text-slate-500"
          style={{ width: LABEL_WIDTH }}
        >
          {rowsLabel}
        </div>
        {chunks.map((chunk) => {
          const overallocation = overallocatedChunks?.get(chunk)
          return (
            <div
              key={chunk}
              className={`flex shrink-0 items-center justify-center border-l border-slate-200 text-xs ${
                overallocation ? 'bg-red-100 font-semibold text-red-800' : 'text-slate-500'
              }`}
              style={{ width: CHUNK_WIDTH }}
              title={overallocation ? `Over capacity: ${overallocation}` : undefined}
            >
              {overallocation && <span className="mr-1">⚠</span>}
              {sprintLabel(chunk, settings)}
            </div>
          )
        })}
      </div>
    </div>
  )
}
