import { expect, test } from 'vitest'
import { newestNote } from './newestNote'

const move = { note: 'Heading out soon.', changedAt: '2030-01-01T09:30:00.5+00:00', changedBy: 'Robin Example' }
const none = { updateBy: '', updateBody: '', updateAt: '' }
const update = { updateBy: 'Sam Sample', updateBody: 'Still going, all good.', updateAt: '2030-01-01T09:40:00.123456Z' }

test('an update after the move shows, with or without a note on the move', () => {
  const shown = { by: 'Sam Sample', text: 'Still going, all good.', kind: 'update' }
  expect(newestNote({ ...move, ...update })).toEqual(shown)
  expect(newestNote({ ...move, ...update, note: '' })).toEqual(shown)
})

test('the note of a move after the update shows', () => {
  const shown = { by: 'Robin Example', text: 'Heading out soon.', kind: 'move' }
  expect(newestNote({ ...move, ...update, changedAt: '2030-01-01T09:50:00+00:00' })).toEqual(shown)
  expect(newestNote({ ...move, ...none })).toEqual(shown)
})

test('a later move with no note leaves no old update next to the new stage', () => {
  expect(newestNote({ ...move, ...update, note: '', changedAt: '2030-01-01T09:50:00+00:00' })).toBeNull()
  expect(newestNote({ ...move, ...none, note: '' })).toBeNull()
})
