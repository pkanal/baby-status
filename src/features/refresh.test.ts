import { describe, expect, it } from 'vitest'
import type { Status } from '@/data/api'
import { afterNoAccess, errorView, needsFull, newStage, refreshMs } from './refresh'

const status: Status = {
  changeId: 4,
  notesChangedAt: '2030-01-01T10:00:00Z',
  pageName: 'Baby Bean',
  dueDate: '',
  stages: ['Waiting', 'Labor started'],
  current: 0,
  stage: 'Waiting',
  note: '',
  changedAt: '2030-01-01T09:00:00Z',
  changedBy: 'Robin Example',
  you: 'Sam Sample',
  role: 'guest',
  arrivedAt: '',
  closed: false,
  notes: [{ id: 7, by: 'Aunt Sam', body: 'Sending big hugs.', createdAt: '2030-01-01T09:45:00Z', kind: 'note' }],
  noteCount: 1,
  updateBy: '',
  updateBody: '',
  updateAt: '',
}
const check = { changeId: 4, notesChangedAt: status.notesChangedAt, closed: false }

describe('needsFull', () => {
  it('loads the full status when nothing is saved', () => {
    expect(needsFull(null, check)).toBe(true)
  })

  it('loads it when the newest move or the notes changed', () => {
    expect(needsFull(status, { ...check, changeId: 5 })).toBe(true)
    expect(needsFull(status, { ...check, notesChangedAt: '2030-01-01T11:00:00Z' })).toBe(true)
  })

  it('loads it when the page closed', () => {
    expect(needsFull(status, { ...check, closed: true })).toBe(true)
  })

  it('loads nothing more when the check shows no change', () => {
    expect(needsFull(status, check)).toBe(false)
    expect(needsFull({ ...status, closed: true }, { ...check, closed: true })).toBe(false)
  })
})

describe('newStage', () => {
  it('gives the stage after a new move', () => {
    expect(newStage(status, { ...status, changeId: 5, stage: 'Labor started' })).toBe('Labor started')
  })

  it('gives nothing on the first load, or when only notes changed', () => {
    expect(newStage(null, status)).toBeNull()
    expect(newStage(status, { ...status, notesChangedAt: '2030-01-01T11:00:00Z' })).toBeNull()
  })
})

describe('afterNoAccess', () => {
  it('sends people to setup on a new copy', () => {
    expect(afterNoAccess(true, false)).toBe('setup')
  })

  it('shows the removed notice only for a removed email, and sign-in for everyone else', () => {
    expect(afterNoAccess(false, true)).toBe('removed')
    expect(afterNoAccess(false, false)).toBe('signin')
  })
})

describe('errorView', () => {
  it('shows removed for no_access, saved or not', () => {
    expect(errorView('no_access', true)).toBe('removed')
    expect(errorView('no_access', false)).toBe('removed')
  })

  it('keeps the saved status on other errors, and shows only the error with none saved', () => {
    expect(errorView('network', true)).toBe('offline')
    expect(errorView('network', false)).toBe('error')
  })
})

it('checks every 30 seconds', () => {
  expect(refreshMs).toBe(30_000)
})
