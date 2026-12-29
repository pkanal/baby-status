import type { ScreenState } from '@e2e/harness'
import { authFixtures } from './auth'
import { fixtureNames } from './names'
import { statusFixtures } from './status'

/** The page before and after a parent posts an update with no stage move, `minutes` before now. */
export function updateFixtures(now: Date, minutes = 5) {
  const { minutesAgo, notes, labor } = statusFixtures(now)
  const at = minutesAgo(minutes)
  const [by, body] = [fixtureNames[0], 'Still going, all good. Slow and steady!']
  const before = { ...labor, changed_at: minutesAgo(40) }
  const after = {
    ...before,
    notes_changed_at: at,
    notes: [{ id: 121, by, body, created_at: at, kind: 'update' }, ...notes.slice(0, 2)],
    note_count: 121,
    update_by: by,
    update_body: body,
    update_at: at,
  }
  return { body, before, after }
}

/** A check_status reply for a page row. */
export const checkOf = (row: { change_id: number; notes_changed_at: string }) => [
  { change_id: row.change_id, notes_changed_at: row.notes_changed_at, closed: false },
]

/** The states of a parent update: a guest sees it, as in mockup 02. */
export function updateStates(now: Date) {
  const { savedSession } = authFixtures(now)
  const { body, after } = updateFixtures(now)
  return {
    update: { rpc: { get_status: { body: [after] } }, storage: savedSession, shows: 'filled', ready: `“${body}”` },
  } satisfies Record<string, ScreenState>
}
