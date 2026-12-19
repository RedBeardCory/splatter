import { describe, expect, it } from 'vitest'
import { createRoadmapDocument } from '../document/roadmapDocument'
import { makeActivity, roadmapWith } from '../test/builders'
import { ImportError } from './exportFormat'
import { validateDocument } from './validate'

function documentWith(order: unknown) {
  const document = createRoadmapDocument('doc', { name: 'Plan', sprintLength: 'weekly', startMonth: { year: 2027, month: 1 } }, '2027-01-01T00:00:00Z')
  const activity = makeActivity()
  if (order !== undefined) (activity as { order?: unknown }).order = order
  document.branches.main.roadmap = roadmapWith([activity])
  return JSON.parse(JSON.stringify(document)) as unknown
}

describe('the order of an activity in a document', () => {
  it.each([[undefined], [0], [-3], [2.5], [1e9]])('accepts %s', (order) => {
    expect(() => validateDocument(documentWith(order))).not.toThrow()
  })

  it.each([['"first"', 'first'], ['a number too large to keep exact', 1e12], ['null', null], ['an object', { n: 1 }]])(
    'rejects %s',
    (_, order) => {
      expect(() => validateDocument(documentWith(order))).toThrow(ImportError)
    },
  )
})
