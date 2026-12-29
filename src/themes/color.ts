/** Color math for themes.test.ts. It works out a theme color the way a browser does. The app does not use it. */

/** Linear sRGB, each channel from 0 to 1. */
export type Rgb = [number, number, number]
type Oklch = { l: number; c: number; h: number }

const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const clamp = (v: number) => Math.min(1, Math.max(0, v))

function fromHex(hex: string): Rgb {
  const channel = (at: number) => toLinear(Number.parseInt(hex.slice(at, at + 2), 16) / 255)
  return [channel(1), channel(3), channel(5)]
}

function fromHsl(hue: number, saturation: number, lightness: number): Rgb {
  const s = saturation / 100
  const l = lightness / 100
  const f = (k: number) => {
    const t = (k + hue / 30) % 12
    return toLinear(l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(t - 3, 9 - t, 1)))
  }
  return [f(0), f(8), f(4)]
}

function fromOklch({ l: L, c, h }: Oklch): Rgb {
  const a = c * Math.cos((h * Math.PI) / 180)
  const b = c * Math.sin((h * Math.PI) / 180)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ]
}

function toOklch([r, g, b]: Rgb): Oklch {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return {
    l: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    c: Math.hypot(A, B),
    h: (Math.atan2(B, A) * 180) / Math.PI,
  }
}

/** Reads each color form that a theme file uses. `lookup` gives the value of a token. */
export function parseColor(value: string, lookup: (token: string) => string): Rgb {
  const token = /^var\((--[\w-]+)\)$/.exec(value)?.[1]
  if (token !== undefined) return parseColor(lookup(token), lookup)
  if (/^#[0-9a-f]{6}$/i.test(value)) return fromHex(value)

  const derived = /^oklch\(from (var\(--[\w-]+\)) ([\d.]+)% ([\d.]+|c) h\)$/.exec(value)
  if (derived !== null) {
    const [, from = '', l, c] = derived
    const base = toOklch(parseColor(from, lookup))
    return fromOklch({ l: Number(l) / 100, c: c === 'c' ? base.c : Number(c), h: base.h })
  }

  const whiteMix = /^color-mix\(in oklch, (var\(--[\w-]+\)), white ([\d.]+)%\)$/.exec(value)
  if (whiteMix !== null) {
    const [, from = '', percent] = whiteMix
    const white = Number(percent) / 100
    const base = toOklch(parseColor(from, lookup))
    // White has no hue, so the mix keeps the hue of the other color.
    return fromOklch({ l: base.l * (1 - white) + white, c: base.c * (1 - white), h: base.h })
  }

  const plain = /^(hsl|oklch)\(([\d.]+)%? ([\d.]+)%? ([\d.]+)%?\)$/.exec(value)
  if (plain === null) throw new Error(`color.ts cannot read the color "${value}"`)
  const [x = 0, y = 0, z = 0] = plain.slice(2).map(Number)
  return plain[1] === 'hsl' ? fromHsl(x, y, z) : fromOklch({ l: x / 100, c: y, h: z })
}

/** The 3 channels from 0 to 255, as a screen shows them. */
export const toBytes = (color: Rgb) => color.map((c) => Math.round(toGamma(c) * 255))

/** The color of `fg` at `alpha` over `bg`. Browsers mix in gamma sRGB. */
export function blend(fg: Rgb, bg: Rgb, alpha: number): Rgb {
  const mix = (f: number, b: number) => toLinear(toGamma(f) * alpha + toGamma(b) * (1 - alpha))
  return [mix(fg[0], bg[0]), mix(fg[1], bg[1]), mix(fg[2], bg[2])]
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b

export function contrast(a: Rgb, b: Rgb) {
  const [hi = 0, lo = 0] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}
