/*
 * Activity bar colours. New activities get a random colour, which can then be changed by hand.
 * Activities saved before colours were stored get one picked from their id instead (see the
 * schema migrations), so they keep the colour they were already shown in.
 */

/** Colours are stored as #rrggbb, the form a colour input gives. Bars add an alpha suffix for their fill. */
export function isHexColor(value: unknown): value is string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value)
}

/** FNV-1a: a small, fast string hash that spreads similar ids far apart. */
function hashString(text: string): number {
  let hash = 0x811c9dc5
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }
  return hash >>> 0
}

function hslToHex(hue: number, saturation: number, lightness: number): string {
  const s = saturation / 100
  const l = lightness / 100
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12
    const value = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))
    return Math.round(value * 255)
      .toString(16)
      .padStart(2, '0')
  }
  return `#${channel(0)}${channel(8)}${channel(4)}`
}

/**
 * A colour from 32 random bits. Saturation and lightness vary a little too, so neighbouring hues
 * are still told apart, but stay in a range where dark text on the pale bar fill remains readable.
 */
function colorFromBits(bits: number): string {
  const hue = bits % 360
  const saturation = 55 + ((bits >>> 9) % 25)
  const lightness = 40 + ((bits >>> 17) % 15)
  return hslToHex(hue, saturation, lightness)
}

/** A fresh random colour for a new activity. */
export function randomActivityColor(random: () => number = Math.random): string {
  return colorFromBits(Math.floor(random() * 2 ** 32) >>> 0)
}

/** The colour an activity saved before colours were stored is given: always the same for the same id. */
export function activityColorFromId(activityId: string): string {
  return colorFromBits(hashString(activityId))
}
