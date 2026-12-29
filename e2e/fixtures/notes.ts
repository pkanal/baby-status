import type { ScreenState, Step } from '@e2e/harness'
import { authFixtures } from './auth'
import { fixtureNames } from './names'
import { asParent, saved, statusFixtures } from './status'

const typed = 'Thinking of you! Text us if you need dinner dropped off.'
const tooLong = 'We are so excited for you both! We have all been counting the days. '.repeat(8).slice(0, 507)

/** The notes states of the status page: the newest 3, none yet, the form with its errors, and the closed page. */
export function noteStates(now: Date) {
  const { done204, savedSession } = authFixtures(now)
  const { minutesAgo, notesAt, notes, waiting, labor, closed } = statusFixtures(now)

  /** A guest at "Waiting" with a parent's note, as in mockup 01. */
  const page = { ...waiting, changed_at: minutesAgo(120), note: 'Bags are packed. We will post here when things start!', you: fixtureNames[4] }
  const mine = { id: 121, by: fixtureNames[4], body: typed, created_at: minutesAgo(0), kind: 'note' }
  const after = { ...page, notes: [mine, ...notes.slice(0, 2)], note_count: 121 }
  const check = { body: [{ change_id: page.change_id, notes_changed_at: notesAt, closed: false }] }

  const type = (value: string): Step => ({ fill: 'Write a note', value })
  const send: Step = { click: 'Post note' }
  // "Back" is the lowest button of the parent view, so a tap on it scrolls to the notes.
  const toNotes: Step[] = [{ click: 'Back to: Waiting' }, { click: 'Cancel' }]
  const rpc: ScreenState['rpc'] = { get_status: { body: [page] } }

  return {
    // The empty fill scrolls to the form, so the screenshot shows the notes and the form.
    notes: { rpc, storage: savedSession, steps: [type('')], shows: 'filled', ready: '120 notes' },
    'notes-empty': {
      rpc: { get_status: { body: [{ ...page, note: '', notes: [], note_count: 0 }] } },
      storage: savedSession,
      steps: [type('')],
      shows: 'empty',
    },
    'note-typing': { rpc, storage: savedSession, steps: [type(typed)], shows: 'filled', ready: '56 / 500 characters' },
    'note-posted': {
      rpc: { check_status: check, post_note: done204, get_status: { body: [after] } },
      storage: { ...savedSession, ...saved(page) },
      steps: [type(typed), send],
      shows: 'filled',
      ready: 'Note posted',
    },
    'note-rate-limit': {
      rpc: { ...rpc, post_note: { status: 400, body: { code: 'P0001', message: 'note_rate_limit' } } },
      storage: savedSession,
      steps: [type('One more!'), send],
      shows: 'error',
    },
    'note-empty': { rpc, storage: savedSession, steps: [send], shows: 'error' },
    'note-too-long': { rpc, storage: savedSession, steps: [type(tooLong), send], shows: 'error' },
    // A parent reads the notes here, with no form.
    'parent-notes': {
      rpc: { get_status: { body: [asParent(labor)] } },
      storage: savedSession,
      steps: toNotes,
      shows: 'filled',
      ready: '120 notes',
    },
    'parent-notes-empty': {
      rpc: { get_status: { body: [{ ...asParent(labor), notes: [], note_count: 0 }] } },
      storage: savedSession,
      steps: toNotes,
      shows: 'empty',
    },
    closed: { rpc: { get_status: { body: [{ ...closed, role: 'parent' }] } }, storage: savedSession, shows: 'filled', ready: 'nobody can post new notes' },
  } satisfies Record<string, ScreenState>
}
