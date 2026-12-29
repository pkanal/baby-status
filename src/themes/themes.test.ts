import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { blend, contrast, parseColor, toBytes } from './color'
import { themeNames } from './names'

const dir = new URL('./', import.meta.url)
const read = (file: string) => readFileSync(new URL(file, dir), 'utf8')
const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/** The [name, value] pairs of the text between 2 braces. */
const declarations = (body: string) =>
  body
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d): [string, string] => [d.slice(0, d.indexOf(':')).trim(), d.slice(d.indexOf(':') + 1).trim()])

const tokensCss = stripComments(read('tokens.css'))
// Every var(--x) that tokens.css reads is a token that each theme must set.
const tokens = new Set([...tokensCss.matchAll(/var\((--[\w-]+)\)/g)].map((m) => m[1]))
const inputs = new Map(declarations(/:root\s*\{([^{}]*)\}/.exec(tokensCss)?.[1] ?? ''))
const themeFiles = readdirSync(dir).filter((f) => f.endsWith('.css') && f !== 'tokens.css')
const indexCss = readFileSync(new URL('../index.css', dir), 'utf8')
const indexHtml = readFileSync(new URL('../../index.html', dir), 'utf8')
const viteConfig = readFileSync(new URL('../../vite.config.ts', dir), 'utf8')

// One [data-theme] rule. After it, a theme can have the same selector in one @supports block,
// for the colors that an older phone cannot work out.
const themeRule =
  /^\[data-theme="([\w-]+)"\]\s*\{([^{}]*)\}(?:\s*@supports \(color: oklch\(from red l c h\)\)\s*\{\s*\[data-theme="([\w-]+)"\]\s*\{([^{}]*)\}\s*\})?$/

const parseTheme = (name: string) => themeRule.exec(stripComments(read(`${name}.css`)).trim())
const light = new Map([...inputs, ...declarations(parseTheme('light')?.[2] ?? '')])

/** The placeholder alpha in a base file, from placeholder:text-foreground/<percent>. */
function placeholderAlpha(file: string) {
  const css = readFileSync(new URL(`../components/ui/${file}`, dir), 'utf8')
  const percent = /placeholder:text-foreground\/(\d+)/.exec(css)?.[1]
  if (percent === undefined) throw new Error(`${file} has no placeholder:text-foreground/<percent>`)
  return Number(percent) / 100
}

describe('themes', () => {
  it('has the 5 tokens that the library does not have', () => {
    for (const t of ['--danger', '--danger-foreground', '--celebrate', '--celebrate-foreground', '--shadow-color']) {
      expect(tokens.has(t)).toBe(true)
    }
  })

  it('has the 4 inputs in tokens.css', () => {
    expect([...inputs.keys()]).toEqual(['--theme-page', '--theme-main', '--theme-celebrate', '--theme-ink'])
  })

  it('has one theme file per name in names.ts', () => {
    expect(themeFiles.map((f) => f.replace('.css', '')).sort()).toEqual([...themeNames].sort())
  })

  for (const name of themeNames) {
    describe(name, () => {
      const match = parseTheme(name)
      const base = declarations(match?.[2] ?? '')
      const derived = declarations(match?.[4] ?? '')
      const plain = new Map([...inputs, ...base])
      const values = new Map([...plain, ...derived])
      const color = (token: string, from = values) => parseColor(`var(${token})`, (t) => from.get(t) ?? `no ${t}`)

      it('is one [data-theme] rule with its own name', () => {
        expect(match?.[1]).toBe(name)
        expect(match?.[3] ?? name).toBe(name)
      })

      it('sets every token and nothing else', () => {
        const names = base.map(([token]) => token)
        expect(new Set(names)).toEqual(tokens)
        expect(names.length).toBe(tokens.size)
        expect(derived.filter(([token]) => !tokens.has(token))).toEqual([])
      })

      it('has one @import line in index.css', () => {
        expect(indexCss).toContain(`@import "./themes/${name}.css";`)
      })

      // The phone setting picks only light or dark, so a later theme has no tag of its own.
      if (name === 'light' || name === 'dark') {
        it('has the page color in index.html, and the light one in the manifest (F20)', () => {
          const inHtml = indexHtml.matchAll(new RegExp(`prefers-color-scheme: ${name}\\)" content="([^"]+)"`, 'g'))
          const inManifest = viteConfig.matchAll(/(?:theme|background)_color: '([^']+)'/g)
          const found = [...inHtml, ...(name === 'light' ? inManifest : [])].map((m) => m[1] ?? '')
          expect(found).toHaveLength(name === 'light' ? 3 : 1)
          for (const hex of found) expect(toBytes(parseColor(hex, String))).toEqual(toBytes(color('--background')))
        })
      }

      it('uses oklch(from ...) only inside @supports, where an older phone skips it', () => {
        expect(base.filter(([, value]) => value.includes('(from '))).toEqual([])
      })

      for (const [token] of derived) {
        it(`has a plain ${token} within 1 step of the derived one`, () => {
          const fallback = toBytes(color(token, plain))
          const steps = toBytes(color(token)).map((channel, i) => Math.abs(channel - (fallback[i] ?? Number.NaN)))
          expect(Math.max(...steps)).toBeLessThanOrEqual(1)
        })
      }

      for (const file of ['input.tsx', 'textarea.tsx']) {
        it(`has placeholder text at 4.5 to 1 in ${file}`, () => {
          const field = color('--secondary-background')
          const placeholder = blend(color('--foreground'), field, placeholderAlpha(file))
          expect(contrast(placeholder, field)).toBeGreaterThanOrEqual(4.5)
        })
      }

      for (const [text, behind] of [
        ['--foreground', '--background'],
        ['--foreground', '--secondary-background'],
        ['--main-foreground', '--main'],
        ['--celebrate-foreground', '--celebrate'],
        ['--danger-foreground', '--danger'],
      ] as const) {
        it(`has ${text} at 4.5 to 1 on ${behind}`, () => {
          expect(contrast(color(text), color(behind))).toBeGreaterThanOrEqual(4.5)
        })
      }

      it('has --main at 3 to 1 on the page and on a card', () => {
        expect(contrast(color('--main'), color('--background'))).toBeGreaterThanOrEqual(3)
        expect(contrast(color('--main'), color('--secondary-background'))).toBeGreaterThanOrEqual(3)
      })

      // The 2 choices are the same in every theme: one is light and one is dark. In dark.css, the card is dark too.
      it('has --main-foreground set to the light card color or ink, whichever has more contrast on --main', () => {
        const [card, ink, main] = [color('--secondary-background', light), color('--theme-ink'), color('--main')]
        const pick = contrast(card, main) > contrast(ink, main) ? card : ink
        expect(toBytes(color('--main-foreground'))).toEqual(toBytes(pick))
      })
    })
  }
})
