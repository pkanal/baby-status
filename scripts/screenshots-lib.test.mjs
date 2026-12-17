import { describe, expect, test } from 'vitest'
import { classify, commentBody, marker, p6Problem, parseShot } from './screenshots-lib.mjs'

const png = (s) => Buffer.from(s)
const differs = (_file, a, b) => !a.equals(b)

describe('classify', () => {
  test('sorts into changed, added, same and removed', () => {
    const news = new Map([['a.x.light.png', png('1')], ['b.x.light.png', png('2')], ['c.x.light.png', png('3')]])
    const mains = new Map([['a.x.light.png', png('1')], ['b.x.light.png', png('9')], ['d.x.light.png', png('4')]])
    expect(classify(news, mains, differs)).toEqual({
      changed: ['b.x.light.png'], added: ['c.x.light.png'], same: ['a.x.light.png'], removed: ['d.x.light.png'],
    })
  })
})

describe('p6Problem', () => {
  test('passes when no visual path changed', () => expect(p6Problem(['scripts/a.mjs'], 0, '')).toBeNull())
  test('passes when a screenshot changed', () => expect(p6Problem(['src/ui/Tag.tsx'], 1, '')).toBeNull())
  test('passes with a No visual change line', () => expect(p6Problem(['src/ui/Tag.tsx'], 0, 'No visual change: a type')).toBeNull())
  test('fails otherwise', () => expect(p6Problem(['src/themes/dark.css'], 0, '')).toMatch(/^P6:/))
})

describe('commentBody', () => {
  const raw = 'https://raw.githubusercontent.com/o/r/abc'
  test('starts with the marker and says when nothing changed', () => {
    const body = commentBody({ result: { changed: [], added: [], same: ['a.x.light.png'], removed: [] }, raw, prDir: 'pr/7' })
    expect(body.startsWith(marker)).toBe(true)
    expect(body).toContain('No screenshot changed.')
  })
  test('has one table per screen, before then after', () => {
    const result = { changed: ['home.filled.dark.png', 'home.filled.light.png'], added: ['people.empty.light.png'], same: [], removed: [] }
    const body = commentBody({ result, raw, prDir: 'pr/7' })
    expect(body).toContain('#### home · filled')
    expect(body).toContain(`| dark | <img src="${raw}/main/home.filled.dark.png" alt="before" width="195"> | <img src="${raw}/pr/7/home.filled.dark.png"`)
    expect(body).toContain('| light | new |')
  })
  test('parseShot reads the file name', () => expect(parseShot('home.loading.dark.png')).toEqual({ screen: 'home · loading', theme: 'dark' }))
})
