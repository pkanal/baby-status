import { describe, expect, it } from 'vitest'
import type { Person } from '@/data/api'
import { cardName, keepNew, onlyYou, roleLabel, toCards } from './peopleList'

const now = Date.parse('2026-12-01T10:00:00Z')

const person = (fields: Partial<Person>): Person => ({
  id: 'a',
  name: 'Sam Sample',
  email: 'sam@example.com',
  role: 'guest',
  joinedAt: '2026-12-01T09:40:00Z',
  addedBy: '',
  you: false,
  isNew: false,
  ...fields,
})

describe('cardName', () => {
  it('gives the name, "Not joined yet" with no name, and " (you)" on your own card', () => {
    expect(cardName(person({}))).toBe('Sam Sample')
    expect(cardName(person({ name: '' }))).toBe('Not joined yet')
    expect(cardName(person({ you: true }))).toBe('Sam Sample (you)')
  })
})

describe('roleLabel', () => {
  it('starts the role with a capital', () => {
    expect(roleLabel('guest')).toBe('Guest')
    expect(roleLabel('parent')).toBe('Parent')
  })
})

describe('onlyYou', () => {
  it('is true when no one else is on the list', () => {
    expect(onlyYou([person({ you: true })])).toBe(true)
    expect(onlyYou([person({ you: true }), person({ id: 'b' })])).toBe(false)
  })
})

describe('keepNew', () => {
  it('keeps the "New" marks of the list before a reload', () => {
    const before = [person({ id: 'a', isNew: true }), person({ id: 'b' })]
    const after = [person({ id: 'c' }), person({ id: 'a' }), person({ id: 'b' })]
    expect(keepNew(before, after).map((p) => p.isNew)).toEqual([false, true, false])
  })
})

describe('toCards', () => {
  it('gives each card its name, role, email and join line, in order', () => {
    const cards = toCards([person({ id: 'b', isNew: true }), person({ id: 'a', role: 'parent', you: true })], now)
    expect(cards).toEqual([
      { id: 'b', name: 'Sam Sample', isNew: true, role: 'Guest', email: 'sam@example.com', joined: 'Joined 20 min ago' },
      { id: 'a', name: 'Sam Sample (you)', isNew: false, role: 'Parent', email: 'sam@example.com', joined: 'Set up the page 20 min ago' },
    ])
  })
})
