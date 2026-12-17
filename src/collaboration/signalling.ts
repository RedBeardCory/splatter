/*
 * Connection codes: the WebRTC offer/answer, compressed and base64 encoded so they are short
 * enough to paste into a chat message. They contain network addresses, so share them privately.
 */

const CODE_PREFIX = 'SPL1-'

async function compress(text: string): Promise<Uint8Array> {
  const stream = new Response(text).body!.pipeThrough(new CompressionStream('deflate-raw'))
  return new Uint8Array(await new Response(stream).arrayBuffer())
}

async function decompress(bytes: Uint8Array): Promise<string> {
  const stream = new Response(bytes as BodyInit).body!.pipeThrough(new DecompressionStream('deflate-raw'))
  return new Response(stream).text()
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function fromBase64Url(text: string): Uint8Array {
  const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'))
  return Uint8Array.from(binary, (character) => character.charCodeAt(0))
}

export async function encodeSignal(description: RTCSessionDescriptionInit): Promise<string> {
  const json = JSON.stringify({ type: description.type, sdp: description.sdp })
  return CODE_PREFIX + toBase64Url(await compress(json))
}

export class InvalidCodeError extends Error {}

export async function decodeSignal(code: string, expectedType: 'offer' | 'answer'): Promise<RTCSessionDescriptionInit> {
  const trimmed = code.trim()
  if (!trimmed.startsWith(CODE_PREFIX)) throw new InvalidCodeError('That is not a Splatter connection code.')

  let description: RTCSessionDescriptionInit
  try {
    description = JSON.parse(await decompress(fromBase64Url(trimmed.slice(CODE_PREFIX.length))))
  } catch {
    throw new InvalidCodeError('The connection code is damaged. Check it was copied completely.')
  }

  if (description.type !== expectedType || typeof description.sdp !== 'string') {
    const expected = expectedType === 'offer' ? 'an invite code' : 'a reply code'
    throw new InvalidCodeError(`This code is not ${expected}.`)
  }
  return description
}
