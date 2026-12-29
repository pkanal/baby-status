import type { ScreenState } from '@e2e/harness'
import { authFixtures } from './auth'
import { fixtureNames } from './names'

const bodies = [
  'Thinking of you all! Sending big hugs.',
  'Bags are packed. We will post here when things start!',
  'The crib is ready at our house too. Can’t wait!',
  'Go team Bean!',
  'Any news yet? No pressure!',
  'Freezer meals are ready when you get home.',
]
const writers = fixtureNames.filter((name) => name !== 'Baby Bean')

/** list_notes rows, newest first: up to 50 notes older than `before`, on a page with `total` notes. */
export function notesPage(now: Date, total: number, before = total + 1) {
  const older = Math.max(before - 1 - 50, 0)
  return Array.from({ length: before - 1 - older }, (_, i) => {
    const id = before - 1 - i
    const age = total - id
    const by = writers[age % writers.length]
    return {
      id,
      by,
      body: bodies[age % bodies.length],
      created_at: new Date(now.getTime() - (1 + age * 3) * 3_600_000).toISOString(),
      older,
      // Robin Example is the parent.
      kind: by === fixtureNames[0] ? 'update' : 'note',
      hidden: false,
      total,
      hidden_total: 0,
    }
  })
}

/** The states of `#/notes`: a page with 120 notes, and one with 4, where no older notes are left. */
export function notesLogStates(now: Date) {
  const { savedSession } = authFixtures(now)
  const listed = (body: unknown): ScreenState['rpc'] => ({ list_notes: { body } })
  return {
    notes: {
      hash: '#/notes',
      list: true,
      states: {
        loading: { rpc: { list_notes: 'hang' }, storage: savedSession },
        error: { rpc: { list_notes: 'offline' }, storage: savedSession },
        empty: { rpc: listed([]), storage: savedSession },
        filled: { rpc: listed(notesPage(now, 120)), storage: savedSession, ready: '120 notes, newest first. 50 at a time.' },
        end: { rpc: listed(notesPage(now, 4)), storage: savedSession, shows: 'filled', ready: '4 notes, newest first.' },
      } satisfies Record<string, ScreenState>,
    },
  }
}
