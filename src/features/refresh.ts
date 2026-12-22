import type { Status, StatusCheck } from '@/data/api'

/** How often an open, visible page calls check_status() (F24). */
export const refreshMs = 30_000

/**
 * True when the page needs get_status(): nothing is saved, or the check shows a change (F24).
 * A close is a change too, so every member sees the closed view on the next check.
 */
export function needsFull(saved: Status | null, check: StatusCheck): boolean {
  if (saved === null) return true
  return saved.changeId !== check.changeId || saved.notesChangedAt !== check.notesChangedAt || saved.closed !== check.closed
}

/** The new stage when a refresh finds a new move, for the "New update!" toast. Otherwise null. */
export function newStage(before: Status | null, after: Status): string | null {
  if (before === null || before.changeId === after.changeId) return null
  return after.stage
}

/**
 * Where a person with no access goes. A new copy sends them to setup. Only a person whose email
 * an admin removed sees the removed notice. Everyone else signs in, for example a person who
 * stopped on the name step, or one whom join refused.
 */
export function afterNoAccess(setupOpen: boolean, emailRemoved: boolean): 'setup' | 'removed' | 'signin' {
  if (setupOpen) return 'setup'
  return emailRemoved ? 'removed' : 'signin'
}

/** What the page shows after an error. */
export type ErrorView = 'removed' | 'offline' | 'error'

/**
 * `removed` for no_access (F26 clears the saved status). With a saved status, any other error
 * shows it with an error box (F32). With nothing saved, the page shows only the error.
 */
export function errorView(code: string, hasSaved: boolean): ErrorView {
  if (code === 'no_access') return 'removed'
  return hasSaved ? 'offline' : 'error'
}
