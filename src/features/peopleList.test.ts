import { describe, expect, it } from 'vitest'
import type { Person } from '@/data/api'
import { cardName, isLastParent, keepNew, onlyYou, removeTexts, roleLabel, toCards } from './peopleList'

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
    const b = person({ id: 'b', isNew: true })
    const a = person({ id: 'a', role: 'parent', you: true })
    expect(toCards([b, a], now)).toEqual([
      { person: b, name: 'Sam Sample', removeName: 'Remove Sam Sample', isNew: true, role: 'Guest', email: 'sam@example.com', joined: 'Joined 20 min ago', locked: false },
      { person: a, name: 'Sam Sample (you)', removeName: 'Remove Sam Sample', isNew: false, role: 'Parent', email: 'sam@example.com', joined: 'Set up the page 20 min ago', locked: true },
    ])
  })
})

describe('isLastParent', () => {
  const parent = person({ id: 'p', role: 'parent' })
  it('is true for the only joined parent, and a parent who has not joined does not count', () => {
    const waiting = person({ id: 'w', role: 'parent', joinedAt: '' })
    expect(isLastParent(parent, [parent, waiting, person({})])).toBe(true)
    expect(isLastParent(waiting, [parent, waiting])).toBe(false)
  })
  it('is false with 2 joined parents', () => {
    expect(isLastParent(parent, [parent, person({ id: 'q', role: 'parent' })])).toBe(false)
  })
})

describe('removeTexts', () => {
  it('names the person, or uses the email with no name', () => {
    expect(removeTexts(person({ name: 'Cousin Max', email: 'max@example.com' }))).toEqual({
      button: 'Remove Cousin Max',
      title: 'Remove Cousin Max?',
      text: 'Cousin Max loses access right away. max@example.com cannot join again. With the shared link, they can still join with a different email.',
      removed: 'Cousin Max removed',
      removedText: 'max@example.com cannot open the page or join again.',
      failed: 'Could not remove Cousin Max',
    })
    expect(removeTexts(person({ name: '', email: 'casey@example.com' })).title).toBe('Remove casey@example.com?')
  })
})
