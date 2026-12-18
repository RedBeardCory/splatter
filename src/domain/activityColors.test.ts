import { describe, expect, it } from 'vitest'
import { activityColorFromId, isHexColor, randomActivityColor } from './activityColors'

describe('activity colours', () => {
  it('are six-digit hex colours, so bars can add an alpha suffix', () => {
    expect(activityColorFromId('anything')).toMatch(/^#[0-9a-f]{6}$/)
    expect(randomActivityColor()).toMatch(/^#[0-9a-f]{6}$/)
    expect(randomActivityColor(() => 0)).toMatch(/^#[0-9a-f]{6}$/)
    expect(randomActivityColor(() => 0.999999999)).toMatch(/^#[0-9a-f]{6}$/)
  })

  it('always gives an id the same colour', () => {
    expect(activityColorFromId('activity-42')).toBe(activityColorFromId('activity-42'))
  })

  it('gives different activities varied colours', () => {
    const fromIds = new Set(Array.from({ length: 50 }, (_, index) => activityColorFromId(`activity-${index}`)))
    expect(fromIds.size).toBeGreaterThan(45)
    const random = new Set(Array.from({ length: 50 }, () => randomActivityColor()))
    expect(random.size).toBeGreaterThan(45)
  })

  it('recognises stored colours', () => {
    expect(isHexColor('#33aaFF')).toBe(true)
    for (const bad of ['#3af', 'red', '#33aaff80', 42, null]) expect(isHexColor(bad)).toBe(false)
  })
})
