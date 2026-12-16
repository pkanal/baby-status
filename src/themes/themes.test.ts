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

      it('is one [data-theme] rule with its own name', () => {
        expect(match?.[1]).toBe(name)
      })

      it('sets every token and nothing else', () => {
        const body = match?.[2] ?? ''
        const decls = body.split(';').map((d) => d.trim()).filter(Boolean)
        const names = decls.map((d) => d.split(':')[0]?.trim())
        expect(names.every((n) => n?.startsWith('--'))).toBe(true)
        expect(new Set(names)).toEqual(tokens)
        expect(names.length).toBe(tokens.size)
      })

      it('has one @import line in index.css', () => {
        expect(indexCss).toContain(`@import "./themes/${name}.css";`)
      })
    })
  }
})
