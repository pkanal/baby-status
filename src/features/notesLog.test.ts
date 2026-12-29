import { expect, test } from 'vitest'
import { addPage, loadMoreText, logSubtitle, nextCursor } from './notesLog'

/** A page with the notes from id `from` down to id `to`. */
const notesPage = (from: number, to: number) => ({
  notes: Array.from({ length: from - to + 1 }, (_, i) => ({ id: from - i, by: 'Aunt Sam', body: 'Hi', createdAt: '2026-12-01T09:00:00Z', kind: 'note', hidden: false })),
  older: to - 1,
})

test('120 notes load in 3 pages, and the count goes 70, 20, none', () => {
  const first = addPage(null, notesPage(120, 71))
  expect(loadMoreText(first)).toBe('Load more (70 older)')
  expect(nextCursor(first)).toBe(71)
  const second = addPage(first, notesPage(70, 21))
  expect(loadMoreText(second)).toBe('Load more (20 older)')
  const third = addPage(second, notesPage(20, 1))
  expect(loadMoreText(third)).toBeNull()
  expect(third.notes.map((n) => n.id)).toEqual(Array.from({ length: 120 }, (_, i) => 120 - i))
})

test('the subtitle counts the notes on screen and the older ones, so it stays the same', () => {
  const first = addPage(null, notesPage(120, 71))
  expect(logSubtitle(first)).toBe('120 notes, newest first. 50 at a time.')
  expect(logSubtitle(addPage(first, notesPage(70, 21)))).toBe('120 notes, newest first. 50 at a time.')
})

test('the subtitle says "50 at a time" only with more than 50 notes', () => {
  expect(logSubtitle(notesPage(12, 1))).toBe('12 notes, newest first.')
  expect(logSubtitle(notesPage(50, 1))).toBe('50 notes, newest first.')
  expect(logSubtitle(notesPage(51, 2))).toBe('51 notes, newest first. 50 at a time.')
})

test('the first page has no cursor', () => {
  expect(nextCursor(null)).toBeNull()
  expect(nextCursor({ notes: [], older: 0 })).toBeNull()
})
