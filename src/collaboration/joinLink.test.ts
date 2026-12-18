import { describe, expect, it } from 'vitest'
import { connectionCodeFrom, inviteCodeFromHash, joinLink } from './joinLink'

const location = { origin: 'https://splatter.example', pathname: '/' }

describe('join links', () => {
  it('round-trips an invite code through the URL fragment', () => {
    const link = joinLink('SPL1-abc_DEF-123', location)
    expect(link).toBe('https://splatter.example/#join=SPL1-abc_DEF-123')
    expect(inviteCodeFromHash(new URL(link).hash)).toBe('SPL1-abc_DEF-123')
  })

  it('finds no invite in an empty or unrelated fragment', () => {
    expect(inviteCodeFromHash('')).toBeNull()
    expect(inviteCodeFromHash('#other=1')).toBeNull()
    expect(inviteCodeFromHash('#join=')).toBeNull()
  })

  it('reads a connection code from a bare code or a join link', () => {
    expect(connectionCodeFrom('  SPL1-abc \n')).toBe('SPL1-abc')
    expect(connectionCodeFrom('https://splatter.example/#join=SPL1-abc')).toBe('SPL1-abc')
    expect(connectionCodeFrom('https://elsewhere.example/#top')).toBe('https://elsewhere.example/#top')
  })
})
