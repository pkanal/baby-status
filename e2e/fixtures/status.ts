import { fixtureNames } from './names'

/** The status fixtures, with times counted back from `now`, the fixed clock of e2e/harness.ts. */
export function statusFixtures(now: Date) {
  const minutesAgo = (minutes: number) => new Date(now.getTime() - minutes * 60_000).toISOString()
  const notesAt = minutesAgo(120)

  /** A get_status row: the page at "Waiting", with no note. */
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
  }
  /** The next move, to "Labor started", with a note. */
  const labor = { ...waiting, change_id: 2, current_index: 1, stage: 'Labor started', note: 'It’s starting! Heading out soon.' }

  /** The move after that, to "At the hospital", with no note. */
  const hospital = { ...labor, change_id: 3, current_index: 2, stage: 'At the hospital', note: '' }

  return { minutesAgo, notesAt, waiting, labor, hospital }
}

type StatusRow = ReturnType<typeof statusFixtures>['waiting']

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
  }
  return { 'baby-status-status': JSON.stringify(status) }
}

/** The same row, seen by a parent. With no note, as in the parent view mockup. */
export function asParent(row: StatusRow): StatusRow {
  return { ...row, role: 'parent', note: '' }
}

/** The error a member function raises for a removed person. */
export const noAccess = { status: 400, body: { code: 'P0001', message: 'no_access' } }
