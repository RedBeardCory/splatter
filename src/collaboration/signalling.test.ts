import { describe, expect, it } from 'vitest'
import { decodeSignal, encodeSignal } from './signalling'

const offer = { type: 'offer' as const, sdp: 'v=0\r\no=- 123 2 IN IP4 127.0.0.1\r\n'.repeat(20) }

describe('connection codes', () => {
  it('round-trips an offer and compresses it', async () => {
    const code = await encodeSignal(offer)
    expect(code.length).toBeLessThan(offer.sdp.length)
    expect(await decodeSignal(code, 'offer')).toEqual(offer)
  })

  it('rejects a code of the wrong kind', async () => {
    const code = await encodeSignal(offer)
    await expect(decodeSignal(code, 'answer')).rejects.toThrow('not a reply code')
  })

  it('rejects damaged codes', async () => {
    await expect(decodeSignal('hello', 'offer')).rejects.toThrow('not a Splatter connection code')
    await expect(decodeSignal('SPL1-!!!!', 'offer')).rejects.toThrow('damaged')
  })
})
