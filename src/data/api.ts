import { AppError, rpc } from './rpc'

/** True while no one has set up the page. Open to anyone, with no sign-in. */
export function setupOpen(): Promise<boolean> {
  return rpc('setup_open')
}

/**
 * Makes the signed-in caller the first parent, and returns their name. The first parent can call
 * it again until setup is done. Raises setup_closed for anyone else.
 */
export async function claimSetup(name: string): Promise<string> {
  return (await rpc('claim_setup', { name })) ?? ''
}

/** Saves the page name and the due date. An empty due date saves none. */
export async function saveSettings(name: string, dueDate: string): Promise<void> {
  await rpc('save_settings', dueDate === '' ? { name } : { name, due_date: dueDate })
}

/** Replaces the stage list with these labels, in order. */
export async function saveStages(stages: string[]): Promise<void> {
  await rpc('save_stages', { stages })
}

/** Finishes setup and returns the first shared link secret. Raises too_few_stages. */
export function finishSetup(): Promise<string> {
  return rpc('finish_setup')
}

/** The small refresh check: the newest change id, when notes last changed, and the closed flag. */
export type StatusCheck = { changeId: number; notesChangedAt: string; closed: boolean }

/** The full status. Empty strings stand for no due date, no note and no name. `current` counts from 0. */
export type Status = {
  changeId: number
  notesChangedAt: string
  pageName: string
  dueDate: string
  stages: string[]
  current: number
  stage: string
  note: string
  changedAt: string
  changedBy: string
  you: string
  role: string
}

/** The small refresh call, every 30 seconds while the tab is visible (F24). */
export async function checkStatus(): Promise<StatusCheck> {
  const [row] = await rpc('check_status')
  if (row === undefined) throw new AppError('unknown')
  return { changeId: row.change_id, notesChangedAt: row.notes_changed_at, closed: row.closed }
}

/** The full status, called on open with no saved status and when a check shows a change. */
export async function getStatus(): Promise<Status> {
  const [row] = await rpc('get_status')
  if (row === undefined) throw new AppError('unknown')
  return {
    changeId: row.change_id,
    notesChangedAt: row.notes_changed_at,
    pageName: row.page_name,
    dueDate: row.due_date,
    stages: row.stages,
    current: row.current_index,
    stage: row.stage,
    note: row.note,
    changedAt: row.changed_at,
    changedBy: row.changed_by,
    you: row.you,
    role: row.role,
  }
}

/**
 * Moves the page to the next stage, or back one stage, with an optional note. An empty note
 * saves none. Raises at_last_stage or at_first_stage at the ends of the list.
 */
export async function moveStage(move: 'next' | 'back', note: string): Promise<void> {
  const args = note.trim() === '' ? {} : { note }
  await (move === 'next' ? rpc('next_stage', args) : rpc('previous_stage', args))
}
