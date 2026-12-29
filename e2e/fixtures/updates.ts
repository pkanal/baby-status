import type { ScreenState, Step } from '@e2e/harness'
import { authFixtures } from './auth'
import { fixtureNames } from './names'
import { asParent, saved, statusFixtures } from './status'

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

/** Types an update in the note field, and posts it. */
export const typeUpdate = (value: string): Step => ({ fill: 'Short note (optional)', value })
export const postUpdate: Step = { click: 'Post update' }

/** The states of a parent update: a guest sees it, and a parent types, posts, or posts nothing. */
export function updateStates(now: Date) {
  const { done204, savedSession } = authFixtures(now)
  const { born } = statusFixtures(now)
  const { body, after } = updateFixtures(now)
  const fresh = updateFixtures(now, 0)
  const rpc: ScreenState['rpc'] = { get_status: { body: [asParent(fresh.before)] } }
  return {
    update: { rpc: { get_status: { body: [after] } }, storage: savedSession, shows: 'filled', ready: `“${body}”` },
    'update-typed': { rpc, storage: savedSession, steps: [typeUpdate(body)], shows: 'filled', ready: '39 / 200 characters' },
    'update-posted': {
      rpc: { check_status: { body: checkOf(fresh.before) }, post_update: done204, get_status: { body: [asParent(fresh.after)] } },
      storage: { ...savedSession, ...saved(asParent(fresh.before)) },
      steps: [typeUpdate(body), postUpdate],
      shows: 'filled',
      ready: 'Update posted',
    },
    'update-last-stage': {
      rpc: { get_status: { body: [{ ...born, role: 'parent' }] } },
      storage: savedSession,
      steps: [typeUpdate('Everyone is asleep. Photos soon!')],
      shows: 'filled',
      ready: 'Tap “Post update” to send it.',
    },
    'update-empty': { rpc, storage: savedSession, steps: [postUpdate], shows: 'error' },
  } satisfies Record<string, ScreenState>
}
