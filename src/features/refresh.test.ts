import { describe, expect, it } from 'vitest'
import type { Status } from '@/data/api'
import { afterNoAccess, errorView, needsFull, newsText, refreshMs } from './refresh'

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
  photo: null,
  details: null,
  place: null,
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

describe('newsText', () => {
  const update = { updateBy: 'Robin Example', updateBody: 'Still going.', updateAt: '2030-01-01T10:05:00.123456Z' }
  /** The page after the post: the server gives the update and the notes change the same time. */
  const posted = { ...status, ...update, notesChangedAt: '2030-01-01T10:05:00.123456+00:00' }
  const moved = { ...status, changeId: 5, stage: 'Labor started' }

  it('gives the stage after a new move, also on a page that just opened', () => {
    expect(newsText(status, moved, true)).toBe('The stage is now: Labor started')
    expect(newsText(status, moved, false)).toBe('The stage is now: Labor started')
  })

  it('names the parent after a new update, on a page that was open', () => {
    expect(newsText(status, posted, true)).toBe('Robin Example posted an update.')
    const next = { updateAt: '2030-01-01T10:06:00Z', notesChangedAt: '2030-01-01T10:06:00Z' }
    expect(newsText(posted, { ...posted, ...next }, true)).toBe('Robin Example posted an update.')
  })

  it('gives nothing for an update that came before the page opened', () => {
    expect(newsText(status, { ...status, ...update }, false)).toBeNull()
    expect(newsText(null, { ...status, ...update }, true)).toBeNull()
  })

  it('gives only the move when both are new', () => {
    expect(newsText(status, { ...moved, ...update }, true)).toBe('The stage is now: Labor started')
  })

  it('gives nothing when only notes changed', () => {
    expect(newsText(null, status, true)).toBeNull()
    expect(newsText(posted, { ...posted, notesChangedAt: '2030-01-01T11:00:00Z' }, true)).toBeNull()
  })

  it('gives nothing for a new, changed or removed photo', () => {
    const photo = { ...posted, notesChangedAt: '2030-01-01T11:00:00Z', photo: { path: 'a.jpg', alt: 'Asleep' } }
    expect(newsText(posted, photo, true)).toBeNull()
    expect(newsText(photo, { ...posted, notesChangedAt: '2030-01-01T12:00:00Z' }, true)).toBeNull()
  })

  it('gives nothing for new baby details', () => {
    const details = { name: 'Robin', weightOz: 116, bornOn: null, bornAt: null, sun: null, moon: null, rising: null }
    expect(newsText(posted, { ...posted, notesChangedAt: '2030-01-01T11:00:00Z', details }, true)).toBeNull()
  })

  it('gives nothing when an admin hides the newest update, with or without an older one', () => {
    const hidden = { ...status, notesChangedAt: '2030-01-01T10:10:00Z' }
    expect(newsText(posted, hidden, true)).toBeNull()
    expect(newsText(posted, { ...hidden, ...update, updateAt: '2030-01-01T09:10:00Z' }, true)).toBeNull()
  })

  it('gives nothing when an admin shows an update again, also on a page that opened while it was hidden', () => {
    const shownAgain = { ...posted, notesChangedAt: '2030-01-01T10:20:00Z' }
    const noUpdate = { ...status, notesChangedAt: '2030-01-01T10:10:00Z' }
    const olderUpdate = { ...noUpdate, ...update, updateAt: '2030-01-01T09:10:00Z' }
    expect(newsText(noUpdate, shownAgain, true)).toBeNull()
    expect(newsText(olderUpdate, shownAgain, true)).toBeNull()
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
