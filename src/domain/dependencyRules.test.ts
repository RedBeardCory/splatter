import { describe, expect, it } from 'vitest'
import { findActivitiesWithWarnings, wouldCreateCycle } from './dependencyRules'
import { makeActivity, roadmapWith } from '../test/builders'

function roadmapWithChain() {
  const roadmap = roadmapWith([
    makeActivity({ id: 'a', startChunk: 0, chunkSpan: 2 }),
    makeActivity({ id: 'b', startChunk: 2, chunkSpan: 1 }),
    makeActivity({ id: 'c', startChunk: 1, chunkSpan: 1 }),
  ])
  roadmap.dependencies['ab'] = { id: 'ab', predecessorId: 'a', successorId: 'b' }
  roadmap.dependencies['bc'] = { id: 'bc', predecessorId: 'b', successorId: 'c' }
  return roadmap
}

describe('dependency warnings', () => {
  it('flags successors that start before their predecessor has finished', () => {
    expect(findActivitiesWithWarnings(roadmapWithChain())).toEqual(new Set(['c']))
  })
})

describe('wouldCreateCycle', () => {
  it('detects direct and indirect loops', () => {
    const roadmap = roadmapWithChain()
    expect(wouldCreateCycle(roadmap, 'c', 'a')).toBe(true)
    expect(wouldCreateCycle(roadmap, 'a', 'a')).toBe(true)
    expect(wouldCreateCycle(roadmap, 'a', 'c')).toBe(false)
  })
})
