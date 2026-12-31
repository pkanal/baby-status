import { fixtureNames } from './names'

/** The photo columns of get_status, for a page with no photo. */
const noPhoto: { photo_path: string | null; photo_alt: string | null } = { photo_path: null, photo_alt: null }

type Text = string | null
/** The detail and place columns of get_status, before the birth and with no place from setup. */
const noDetails: {
  baby_name: Text; weight_oz: number | null; born_on: Text; born_at: Text; sun_sign: Text; moon_sign: Text; rising_sign: Text
  place_name: Text; lat: number | null; lng: number | null; time_zone: Text
} = {
  baby_name: null, weight_oz: null, born_on: null, born_at: null, sun_sign: null, moon_sign: null, rising_sign: null,
  place_name: null, lat: null, lng: null, time_zone: null,
}

/** The status fixtures, with times counted back from `now`, the fixed clock of e2e/harness.ts. */
export function statusFixtures(now: Date) {
  const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()
  const notesAt = minutesAgo(120)

  /** The newest 3 notes on a page with 120, as in mockup 01. The second one is a parent update. */
  const notes = [
    { id: 120, by: fixtureNames[4], body: 'Thinking of you all! Sending big hugs.', created_at: minutesAgo(60), kind: 'note' },
    { id: 119, by: fixtureNames[0], body: 'Bags are packed. We will post here when things start!', created_at: minutesAgo(2 * 60), kind: 'update' },
    { id: 118, by: fixtureNames[3], body: 'The crib is ready at our house too.\nCan’t wait!', created_at: minutesAgo(3 * 60), kind: 'note' },
  ]

  /** A get_status row: the page at "Waiting", with no note. The move is newer than the newest update. */
  const waiting = {
    change_id: 1,
    notes_changed_at: notesAt,
    page_name: fixtureNames[2],
    due_date: '',
    stages: ['Waiting', 'Labor started', 'At the hospital', 'Baby is here!'],
    current_index: 0,
    stage: 'Waiting',
    note: '',
    changed_at: minutesAgo(20),
    changed_by: fixtureNames[0],
    you: fixtureNames[1],
    role: 'guest',
    arrived_at: '',
    closed: false,
    notes,
    note_count: 120,
    update_by: fixtureNames[0],
    update_body: 'Bags are packed. We will post here when things start!',
    update_at: minutesAgo(2 * 60),
    ...noPhoto,
    ...noDetails,
  }
  /** The next move, to "Labor started", with a note. */
  const labor = { ...waiting, change_id: 2, current_index: 1, stage: 'Labor started', note: 'It’s starting! Heading out soon.' }

  /** The move after that, to "At the hospital", with no note. */
  const hospital = { ...labor, change_id: 3, current_index: 2, stage: 'At the hospital', note: '' }

  /** The last stage, "Baby is here!", 10 minutes ago, with a note, as in mockup 03. */
  const born = {
    ...hospital,
    change_id: 4,
    current_index: 3,
    stage: 'Baby is here!',
    note: 'Everyone is healthy and sleepy. Thank you for all the love!',
    changed_at: minutesAgo(10),
    arrived_at: minutesAgo(10),
  }

  /** The same page after a parent closed it, 3 days later, as in mockup 26. */
  const closed = { ...born, changed_at: minutesAgo(3 * 24 * 60), arrived_at: minutesAgo(3 * 24 * 60), update_at: minutesAgo(4 * 24 * 60), closed: true }

  return { minutesAgo, notesAt, notes, waiting, labor, hospital, born, closed }
}

/** Any fixture name can be the reader. */
type StatusRow = Omit<ReturnType<typeof statusFixtures>['waiting'], 'you'> & { you: string }

/** A status this browser saved on an earlier visit, under the key in src/features/savedStatus.ts. */
export function saved(row: StatusRow): Record<string, string> {
  const status = {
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
    arrivedAt: row.arrived_at,
    closed: row.closed,
    notes: row.notes.map((n) => ({ id: n.id, by: n.by, body: n.body, createdAt: n.created_at, kind: n.kind })),
    noteCount: row.note_count,
    updateBy: row.update_by,
    updateBody: row.update_body,
    updateAt: row.update_at,
    photo: row.photo_path === null ? null : { path: row.photo_path, alt: row.photo_alt },
    details: row.baby_name === null ? null : {
      name: row.baby_name, weightOz: row.weight_oz, bornOn: row.born_on, bornAt: row.born_at, sun: row.sun_sign, moon: row.moon_sign, rising: row.rising_sign,
    },
    place: row.place_name === null ? null : { name: row.place_name, lat: row.lat, lng: row.lng, timeZone: row.time_zone },
  }
  return { 'baby-status-status': JSON.stringify(status) }
}

/** The same row, seen by a parent. With no note, as in the parent view mockup. */
export function asParent(row: StatusRow): StatusRow {
  return { ...row, role: 'parent', note: '' }
}

/** The error a member function raises for a removed person. */
export const noAccess = { status: 400, body: { code: 'P0001', message: 'no_access' } }
