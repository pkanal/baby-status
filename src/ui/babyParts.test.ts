import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { BabyStats } from './BabyStats'
import { BigThree } from './BigThree'
import { PlaceField } from './PlaceField'

const text = (markup: string) => markup.replace(/<[^>]*>/g, '|').replace(/\|+/g, '|')
const signs = { sun: 'Gemini', moon: 'Cancer', rising: 'Taurus' } as const
const bigThree = (props: Partial<Parameters<typeof BigThree>[0]>) =>
  renderToStaticMarkup(createElement(BigThree, { name: 'Robin', signs, layout: 'tiles', ...props }))

test('BabyStats leaves out a row with no value', () => {
  const rows = [
    { emoji: '🏷️', label: 'Name', value: 'Robin' },
    { emoji: '⚖️', label: 'Weight', value: null },
  ]
  const out = renderToStaticMarkup(createElement(BabyStats, { rows }))
  expect(out).toContain('Robin')
  expect(out).not.toContain('Weight')
})

test('BigThree has its own heading for 3 signs and for fewer', () => {
  expect(bigThree({})).toContain('Robin&#x27;s big three')
  const two = bigThree({ signs: { ...signs, rising: null } })
  expect(two).toContain('Robin&#x27;s signs')
  expect(two).not.toContain('Rising')
})

test('BigThree with no sign shows nothing, not even a title', () => {
  expect(bigThree({ signs: { sun: null, moon: null, rising: null }, title: 'Preview of the signs' })).toBe('')
})

test('BigThree as a list shows the title and one line for each sign', () => {
  const out = text(bigThree({ layout: 'list', title: 'Preview of the signs' }))
  expect(out).toContain('Preview of the signs')
  expect(out).toContain('Rising in Taurus')
  expect(out).not.toContain('big three')
})

test('PlaceField shows a saved place, or the fields', () => {
  const value = { name: 'Toronto', lat: '43.65', lng: '-79.38', timeZone: 'America/Toronto' }
  const place = (mode: 'fields' | 'saved') =>
    renderToStaticMarkup(createElement(PlaceField, { legend: 'Birth place', value, mode, onChange: () => {} }))
  expect(text(place('saved'))).toBe('|Birth place|Toronto|43.65, -79.38|Time zone: America/Toronto|Change|')
  expect(place('fields')).toContain('<option selected="">America/Toronto</option>')
})
