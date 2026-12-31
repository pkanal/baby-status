import { AppError, isNotes, rpc } from './rpc'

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

/** A note on the status page or in the full log. `by` is the writer's name. A parent update has the kind 'update'. */
export type Note = { id: number; by: string; body: string; createdAt: string; kind: string }

/** The birth photo: its path in the photos bucket, and what it shows, for a screen reader. */
export type Photo = { path: string; alt: string }

/**
 * The full status. Empty strings stand for no due date, no note and no name. `current` counts
 * from 0. `arrivedAt` is the ISO time of the move to the last stage, empty before it. `notes`
 * holds the newest 3 notes and `noteCount` counts all. `updateBody` is the newest parent update.
 */
export type Status = {
  changeId: number; notesChangedAt: string
  pageName: string; dueDate: string
  stages: string[]; current: number; stage: string
  note: string; changedAt: string; changedBy: string
  you: string; role: string
  arrivedAt: string; closed: boolean
  notes: Note[]; noteCount: number
  updateBy: string; updateBody: string; updateAt: string
  photo: Photo | null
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
  if (row === undefined || !isNotes(row.notes)) throw new AppError('unknown')
  return {
    changeId: row.change_id, notesChangedAt: row.notes_changed_at,
    pageName: row.page_name, dueDate: row.due_date,
    stages: row.stages, current: row.current_index, stage: row.stage,
    note: row.note, changedAt: row.changed_at, changedBy: row.changed_by,
    you: row.you, role: row.role,
    arrivedAt: row.arrived_at, closed: row.closed,
    notes: row.notes.map((n) => ({ id: n.id, by: n.by, body: n.body, createdAt: n.created_at, kind: n.kind })),
    noteCount: row.note_count,
    updateBy: row.update_by, updateBody: row.update_body, updateAt: row.update_at,
    photo: row.photo_path && row.photo_alt ? { path: row.photo_path, alt: row.photo_alt } : null,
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

/** Posts a note. Raises note_empty, note_too_long, or note_rate_limit after 10 notes in an hour. */
export async function postNote(body: string): Promise<void> {
  await rpc('post_note', { body })
}

/** Posts a parent update, with no stage move. Raises note_empty, update_too_long or note_rate_limit. */
export async function postUpdate(body: string): Promise<void> {
  await rpc('post_update', { body })
}

/**
 * Up to 50 notes older than the note `before`, newest first, or the newest 50 for null. An admin
 * gets the hidden notes too, or only those with `onlyHidden`. `older` counts the notes after these.
 * `counts` has all notes the caller can see, and the hidden ones. It is null when no note comes back.
 */
export async function listNotes(before: number | null, onlyHidden = false) {
  const rows = await rpc('list_notes', { ...(before === null ? {} : { before_id: before }), ...(onlyHidden ? { only_hidden: true } : {}) })
  const [first] = rows
  return {
    notes: rows.map((n) => ({ id: n.id, by: n.by, body: n.body, createdAt: n.created_at, kind: n.kind, hidden: n.hidden })),
    older: first?.older ?? 0,
    counts: first === undefined ? null : { total: first.total, hidden: first.hidden_total },
  }
}

/** Hides a note from guests, or shows it again. Admins only. Raises closed on a closed page. */
export async function setNoteHidden(id: number, hidden: boolean): Promise<void> {
  await (hidden ? rpc('hide_note', { note_id: id }) : rpc('show_note', { note_id: id }))
}

/**
 * Puts an uploaded photo on the page. Returns the path of the photo it replaced, or null when it
 * replaced none, also when only the description changed. Raises photo_text_empty and closed.
 */
export function savePhoto({ path, alt }: Photo): Promise<string | null> {
  return rpc('save_photo', { path, alt })
}

/** Takes the photo off the page. Returns its path, or null when there was no photo. Raises closed. */
export function removePhoto(): Promise<string | null> {
  return rpc('remove_photo')
}

/** Closes the page. Nobody new can join and nothing changes after that. A second close changes nothing. */
export async function closePage(): Promise<void> {
  await rpc('close_page')
}

/** 'removed' when the email belongs to a removed person, otherwise 'ok'. Open to anyone, with no sign-in. */
export async function checkEmail(email: string): Promise<'removed' | 'ok'> {
  return (await rpc('check_email', { email })) === 'removed' ? 'removed' : 'ok'
}

/** After a join: the role, whether it was the first join, the person's name and the page name. */
export type Joined = { role: string; first: boolean; you: string; pageName: string }

/**
 * Links the signed-in person to their row, or adds them as a guest with the shared link secret.
 * The sign-in screen sends no secret. Raises name_needed when the person has no name yet, and
 * removed, not_on_list, bad_link or not_ready when they cannot join.
 */
export async function join(secret: string | null, name: string | null): Promise<Joined> {
  const [row] = await rpc('join', { ...(secret === null ? {} : { link_secret: secret }), ...(name === null ? {} : { name }) })
  if (row === undefined) throw new AppError('unknown')
  return { role: row.role, first: row.first_join, you: row.you, pageName: row.page_name }
}

/** The current shared link secret, for admins. */
export function getShareLink(): Promise<string> {
  return rpc('get_share_link')
}

/** Replaces the shared link secret and returns the new one. The old link stops working. */
export function makeNewLink(): Promise<string> {
  return rpc('make_new_link')
}

/**
 * Pre-approves an email as a parent. When that person signs in, they become a parent and type
 * their own name. Raises removed for a removed email and duplicate_email for one on the list.
 */
export async function addParent(email: string): Promise<void> {
  await rpc('add_person', { name: '', email, role: 'parent' })
}

/** One person on the People list. Empty strings stand for no name, not joined yet and no adder. */
export type Person = { id: string; name: string; email: string; role: string; joinedAt: string; addedBy: string; you: boolean }

/** Everyone on the list who is not removed, newest first. */
export async function listPeople(): Promise<Person[]> {
  const rows = await rpc('list_people')
  return rows.map(({ joined_at: joinedAt, added_by: addedBy, is_you: you, ...person }) => ({ ...person, joinedAt, addedBy, you }))
}

/** Removes a person. They lose access on their next call. Raises last_parent for the last joined parent. */
export async function removePerson(id: string): Promise<void> {
  await rpc('remove_person', { person_id: id })
}

/** Saves this phone for alerts. A phone that another person saved before moves to the caller. Raises closed. */
export async function savePhone(phone: { endpoint: string; p256dh: string; auth: string }): Promise<void> {
  await rpc('save_push_subscription', phone)
}

/** Forgets this phone, so it gets no more alerts. Raises closed on a closed page. */
export async function removePhone(endpoint: string): Promise<void> {
  await rpc('remove_push_subscription', { endpoint })
}
