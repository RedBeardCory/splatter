import { describe, expect, it } from 'vitest'
import { makeActivity, roadmapWith } from '../test/builders'
import { resolveConflicts, threeWayMerge } from './merge'
import type { Roadmap } from '../domain/types'

function edit(roadmap: Roadmap, change: (draft: Roadmap) => void): Roadmap {
  const draft = structuredClone(roadmap)
  change(draft)
  return draft
}

const base = roadmapWith([makeActivity({ id: 'a' }), makeActivity({ id: 'b' })])

describe('threeWayMerge', () => {
  it('takes changes made only on one side', () => {
    const main = edit(base, (r) => (r.activities['a'].name = 'Main edit'))
    const branch = edit(base, (r) => {
      r.activities['b'].name = 'Branch edit'
      r.activities['c'] = makeActivity({ id: 'c' })
    })

    const result = threeWayMerge(base, main, branch)
    expect(result.conflicts).toEqual([])
    expect(result.merged.activities['a'].name).toBe('Main edit')
    expect(result.merged.activities['b'].name).toBe('Branch edit')
    expect(result.merged.activities['c']).toBeDefined()
  })

  it('accepts identical changes on both sides without a conflict', () => {
    const changed = edit(base, (r) => (r.activities['a'].name = 'Same'))
    expect(threeWayMerge(base, changed, structuredClone(changed)).conflicts).toEqual([])
  })

  it('reports different changes to the same item as a conflict', () => {
    const main = edit(base, (r) => (r.activities['a'].name = 'Main'))
    const branch = edit(base, (r) => (r.activities['a'].name = 'Branch'))

    const result = threeWayMerge(base, main, branch)
    expect(result.conflicts.map((c) => c.key)).toEqual(['activities:a'])
    expect(resolveConflicts(result, {}).activities['a'].name).toBe('Main')
    expect(resolveConflicts(result, { 'activities:a': 'branch' }).activities['a'].name).toBe('Branch')
  })

  it('reports an edit on one side and a delete on the other as a conflict', () => {
    const main = edit(base, (r) => delete r.activities['a'])
    const branch = edit(base, (r) => (r.activities['a'].name = 'Branch'))
    expect(threeWayMerge(base, main, branch).conflicts).toHaveLength(1)
  })

  it('removes items whose parent was deleted on the other side', () => {
    const main = edit(base, (r) => {
      delete r.features['feature-1']
      delete r.activities['a']
      delete r.activities['b']
    })
    const branch = edit(base, (r) => (r.activities['c'] = makeActivity({ id: 'c' })))

    const result = threeWayMerge(base, main, branch)
    expect(resolveConflicts(result, {}).activities).toEqual({})
  })
})
