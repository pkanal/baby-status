import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { themeNames } from './names'

const dir = new URL('./', import.meta.url)
const read = (file: string) => readFileSync(new URL(file, dir), 'utf8')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

// Every var(--x) that tokens.css reads is a token that each theme must set.
const tokens = new Set([...read('tokens.css').matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))
const themeFiles = readdirSync(dir).filter((f) => f.endsWith('.css') && f !== 'tokens.css')
const indexCss = readFileSync(new URL('../index.css', dir), 'utf8')

type Rgb = [number, number, number]

/** Linear sRGB from a theme value: hsl(h s% l%) or oklch(l% c h). An alpha part is left out. */
function parseColor(value: string): Rgb {
  const n = (value.match(/-?[\d.]+/g) ?? []).map(Number)
  const [x = 0, y = 0, z = 0] = n
  if (value.startsWith('hsl(')) {
    const s = y / 100
    const l = z / 100
    const f = (k: number) => {
      const t = (k + x / 30) % 12
      const c = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(t - 3, 9 - t, 1))
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return [f(0), f(8), f(4)]
  }
  if (value.startsWith('oklch(')) {
    const L = x / 100
    const a = y * Math.cos((z * Math.PI) / 180)
    const b = y * Math.sin((z * Math.PI) / 180)
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
    const clamp = (v: number) => Math.min(1, Math.max(0, v))
    return [
      clamp(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      clamp(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      clamp(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    ]
  }
  throw new Error(`themes.test.ts cannot read the color ${value}`)
}

const toGamma = (c: number) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
const toLinear = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

/** The color of `fg` at `alpha` over `bg`. Browsers mix in gamma sRGB. */
function blend(fg: Rgb, bg: Rgb, alpha: number): Rgb {
  const mix = (f: number, b: number) => toLinear(toGamma(f) * alpha + toGamma(b) * (1 - alpha))
  return [mix(fg[0], bg[0]), mix(fg[1], bg[1]), mix(fg[2], bg[2])]
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b
function contrast(a: Rgb, b: Rgb) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p)
  return ((hi ?? 0) + 0.05) / ((lo ?? 0) + 0.05)
}

/** The placeholder alpha in a base file, from placeholder:text-foreground/<percent>. */
function placeholderAlpha(file: string) {
  const css = readFileSync(new URL(`../components/ui/${file}`, dir), 'utf8')
  const percent = /placeholder:text-foreground\/(\d+)/.exec(css)?.[1]
  if (percent === undefined) throw new Error(`${file} has no placeholder:text-foreground/<percent>`)
  return Number(percent) / 100
}

describe('themes', () => {
  it('has the 4 tokens that the library does not have', () => {
    for (const t of ['--danger', '--danger-foreground', '--celebrate', '--shadow-color']) {
      expect(tokens.has(t)).toBe(true)
    }
  })

  it('has one theme file per name in names.ts', () => {
    expect(themeFiles.map((f) => f.replace('.css', '')).sort()).toEqual([...themeNames].sort())
  })

  for (const name of themeNames) {
    describe(name, () => {
      const css = stripComments(read(`${name}.css`)).trim()
      const match = /^\[data-theme="([\w-]+)"\]\s*\{([^{}]*)\}$/.exec(css)
      const decls = (match?.[2] ?? '').split(';').map((d) => d.trim()).filter(Boolean)
      const values = new Map(decls.map((d) => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()]))
      const color = (token: string) => parseColor(values.get(token) ?? '')

      it('is one [data-theme] rule with its own name', () => {
        expect(match?.[1]).toBe(name)
      })

      it('sets every token and nothing else', () => {
        const names = decls.map((d) => d.split(':')[0]?.trim())
        expect(names.every((n) => n?.startsWith('--'))).toBe(true)
        expect(new Set(names)).toEqual(tokens)
        expect(names.length).toBe(tokens.size)
      })

      it('has one @import line in index.css', () => {
        expect(indexCss).toContain(`@import "./themes/${name}.css";`)
      })

      for (const file of ['input.tsx', 'textarea.tsx']) {
        it(`has placeholder text at 4.5 to 1 in ${file}`, () => {
          const field = color('--secondary-background')
          const placeholder = blend(color('--foreground'), field, placeholderAlpha(file))
          expect(contrast(placeholder, field)).toBeGreaterThanOrEqual(4.5)
        })
      }

      it('has --main at 3 to 1 on the page and on a card', () => {
        expect(contrast(color('--main'), color('--background'))).toBeGreaterThanOrEqual(3)
        expect(contrast(color('--main'), color('--secondary-background'))).toBeGreaterThanOrEqual(3)
      })

      it('has --main-foreground at 4.5 to 1 on --main', () => {
        expect(contrast(color('--main-foreground'), color('--main'))).toBeGreaterThanOrEqual(4.5)
      })
    })
  }
})
