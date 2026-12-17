import { getLastChunk } from '../../domain/allocation'
import { isDependencyBroken } from '../../domain/dependencyRules'
import type { Roadmap } from '../../domain/types'
import { CHUNK_WIDTH, ROW_HEIGHT } from './layout'

interface DependencyLinesProps {
  roadmap: Roadmap
  /** Row index of every activity currently shown, keyed by activity id. */
  activityRows: Map<string, number>
  width: number
  height: number
}

/** Draws an arrow from the end of each predecessor to the start of its successor. */
export function DependencyLines({ roadmap, activityRows, width, height }: DependencyLinesProps) {
  return (
    <svg className="pointer-events-none absolute top-0 z-10" style={{ left: 0 }} width={width} height={height}>
      <defs>
        <ArrowHead id="arrow-ok" color="#64748b" />
        <ArrowHead id="arrow-broken" color="#dc2626" />
      </defs>
      {Object.values(roadmap.dependencies).map((dependency) => {
        const predecessor = roadmap.activities[dependency.predecessorId]
        const successor = roadmap.activities[dependency.successorId]
        const fromRow = activityRows.get(dependency.predecessorId)
        const toRow = activityRows.get(dependency.successorId)
        if (!predecessor || !successor || fromRow === undefined || toRow === undefined) return null

        const startX = (getLastChunk(predecessor) + 1) * CHUNK_WIDTH - 2
        const startY = fromRow * ROW_HEIGHT + ROW_HEIGHT / 2
        const endX = successor.startChunk * CHUNK_WIDTH + 2
        const endY = toRow * ROW_HEIGHT + ROW_HEIGHT / 2
        const bend = Math.max(24, Math.abs(endX - startX) / 2)
        const broken = isDependencyBroken(roadmap, dependency)

        return (
          <path
            key={dependency.id}
            d={`M ${startX} ${startY} C ${startX + bend} ${startY}, ${endX - bend} ${endY}, ${endX} ${endY}`}
            fill="none"
            stroke={broken ? '#dc2626' : '#64748b'}
            strokeWidth={1.5}
            strokeDasharray={broken ? '4 3' : undefined}
            markerEnd={`url(#${broken ? 'arrow-broken' : 'arrow-ok'})`}
          />
        )
      })}
    </svg>
  )
}

function ArrowHead({ id, color }: { id: string; color: string }) {
  return (
    <marker id={id} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 0 L 10 5 L 0 10 z" fill={color} />
    </marker>
  )
}
