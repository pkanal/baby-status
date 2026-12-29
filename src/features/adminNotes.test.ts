import { expect, test } from 'vitest'
import { adminNotesFor, focusAfter, hideButton, notesTabs, withHidden, withReply, type AdminList } from './adminNotes'

const note = (id: number, hidden = false) => ({ id, by: 'Aunt Sam', body: 'Hi', createdAt: '2026-12-01T09:00:00Z', kind: 'note', hidden })
const all: AdminList = { tab: 'all', page: { notes: [note(4), note(3, true), note(2)], older: 1 }, counts: { total: 4, hidden: 1 } }
const onlyHidden: AdminList = { tab: 'hidden', page: { notes: [note(4, true), note(3, true), note(1, true)], older: 0 }, counts: { total: 9, hidden: 3 } }

test('parents and helpers get the admin notes until close, and only parents get the menu', () => {
  expect(adminNotesFor({ role: 'parent', closed: false })).toEqual({ menu: true })
  expect(adminNotesFor({ role: 'helper', closed: false })).toEqual({ menu: false })
  expect(adminNotesFor({ role: 'guest', closed: false })).toBeNull()
  expect(adminNotesFor({ role: 'parent', closed: true })).toBeNull()
})

test('the tabs show both counts', () => {
  expect(notesTabs({ total: 120, hidden: 2 }).map((t) => t.label)).toEqual(['All (120)', 'Hidden (2)'])
})

test('a hide marks the note in its place in "All", and the count goes up', () => {
  const after = withHidden(all, 4, true)
  expect(after.page).toEqual({ notes: [note(4, true), note(3, true), note(2)], older: 1 })
  expect(after.counts).toEqual({ total: 4, hidden: 2 })
})

test('"Show again" clears the mark in "All", and drops the note from "Hidden"', () => {
  expect(withHidden(all, 3, false).page?.notes.map((n) => n.hidden)).toEqual([false, false, false])
  const after = withHidden(onlyHidden, 3, false)
  expect(after.page?.notes.map((n) => n.id)).toEqual([4, 1])
  expect(after.counts).toEqual({ total: 9, hidden: 2 })
})

test('a list that already has the change, or does not have the note, stays the same', () => {
  expect(withHidden(all, 3, true)).toBe(all)
  expect(withHidden(all, 99, true)).toBe(all)
  const loading: AdminList = { ...all, page: null }
  expect(withHidden(loading, 4, true)).toBe(loading)
})

test('a reply adds its notes and sets the counts', () => {
  const after = withReply(all, { notes: [note(1)], older: 0, counts: { total: 5, hidden: 2 } })
  expect(after.page?.notes.map((n) => n.id)).toEqual([4, 3, 2, 1])
  expect(after.counts).toEqual({ total: 5, hidden: 2 })
})

test('an empty first page sets the count of its tab to 0, and an empty later page changes no count', () => {
  const empty = { notes: [], older: 0, counts: null }
  expect(withReply({ ...all, page: null }, empty).counts).toEqual({ total: 0, hidden: 0 })
  expect(withReply({ ...onlyHidden, page: null }, empty).counts).toEqual({ total: 9, hidden: 0 })
  expect(withReply(all, empty).counts).toEqual(all.counts)
})

test('focus stays on the note in "All", and goes to the next note in "Hidden"', () => {
  expect(focusAfter(all, 4)).toBe(4)
  expect(focusAfter(onlyHidden, 4)).toBe(3)
  expect(focusAfter(onlyHidden, 1)).toBe(3)
  expect(focusAfter({ ...onlyHidden, page: { notes: [note(4, true)], older: 0 } }, 4)).toBeNull()
})

test('each button names the writer for screen readers', () => {
  expect(hideButton({ by: 'Aunt Sam', hidden: false })).toEqual({ text: 'Hide', name: 'Hide: note from Aunt Sam' })
  expect(hideButton({ by: 'Aunt Sam', hidden: true })).toEqual({ text: 'Show again', name: 'Show again: note from Aunt Sam' })
})
