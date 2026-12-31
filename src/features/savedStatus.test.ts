import { describe, expect, it } from 'vitest'
import type { Status } from '@/data/api'
import { clearSaved, loadSaved, savedKey, saveStatus, type Store } from './savedStatus'

const status: Status = {
  changeId: 2,
  notesChangedAt: '2030-01-01T10:00:00Z',
  pageName: 'Baby Bean',
  dueDate: '2030-06-01',
  stages: ['Waiting', 'Labor started'],
  current: 1,
  stage: 'Labor started',
  note: 'Heading out soon.',
  changedAt: '2030-01-01T09:30:00Z',
  changedBy: 'Robin Example',
  you: 'Sam Sample',
  role: 'guest',
  arrivedAt: '',
  closed: false,
  notes: [{ id: 7, by: 'Aunt Sam', body: 'Sending big hugs.', createdAt: '2030-01-01T09:45:00Z', kind: 'note' }],
  noteCount: 1,
  updateBy: 'Robin Example',
  updateBody: 'Still going, all good.',
  updateAt: '2030-01-01T09:40:00Z',
  photo: { path: 'a.jpg', alt: 'Asleep in a soft hat' },
  details: { name: 'Robin', weightOz: 116, bornOn: '2030-06-03', bornAt: null, sun: 'Gemini', moon: 'Cancer', rising: null },
  place: { name: 'Toronto', lat: 43.65, lng: -79.38, timeZone: 'America/Toronto' },
}

function memory(): Store & { items: Map<string, string> } {
  const items = new Map<string, string>()
  return {
    items,
    getItem: (k) => items.get(k) ?? null,
    setItem: (k, v) => void items.set(k, v),
    removeItem: (k) => void items.delete(k),
  }
}

const blocked: Store = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('blocked')
  },
  removeItem: () => {
    throw new Error('blocked')
  },
}

describe('saved status', () => {
  it('gives back what it saved', () => {
    const store = memory()
    saveStatus(store, status)
    expect(loadSaved(store)).toEqual(status)
  })

  it('gives null when nothing is saved', () => {
    expect(loadSaved(memory())).toBeNull()
  })

  it('gives null for text that does not parse or has the wrong shape', () => {
    const store = memory()
    store.setItem(savedKey, '{not json')
    expect(loadSaved(store)).toBeNull()
    store.setItem(savedKey, JSON.stringify({ ...status, stages: [1] }))
    expect(loadSaved(store)).toBeNull()
    store.setItem(savedKey, JSON.stringify({ ...status, stage: null }))
    expect(loadSaved(store)).toBeNull()
    // A status saved before "End the page" has no closed flag, so the page loads a new one.
    const { closed: _closed, ...old } = status
    store.setItem(savedKey, JSON.stringify(old))
    expect(loadSaved(store)).toBeNull()
    // A status saved before notes has no list of notes, so the page loads a new one.
    const { notes: _notes, ...noNotes } = status
    store.setItem(savedKey, JSON.stringify(noNotes))
    expect(loadSaved(store)).toBeNull()
    // A status saved before parent updates has no update, so the page loads a new one.
    const { updateAt: _updateAt, ...noUpdate } = status
    store.setItem(savedKey, JSON.stringify(noUpdate))
    expect(loadSaved(store)).toBeNull()
    // A status saved before the birth photo has no photo field, so the page loads a new one.
    const { photo: _photo, ...noPhoto } = status
    store.setItem(savedKey, JSON.stringify(noPhoto))
    expect(loadSaved(store)).toBeNull()
    store.setItem(savedKey, JSON.stringify({ ...status, photo: { path: 'a.jpg' } }))
    expect(loadSaved(store)).toBeNull()
    store.setItem(savedKey, JSON.stringify({ ...status, photo: null }))
    expect(loadSaved(store)).toEqual({ ...status, photo: null })
    // A status saved before the baby details has no such fields, so the page loads a new one.
    const { details: _details, ...noDetails } = status
    const { place: _place, ...noPlace } = status
    for (const bad of [noDetails, noPlace, { ...status, details: { name: 'Robin' } }, { ...status, place: { ...status.place, lat: '43.65' } }]) {
      store.setItem(savedKey, JSON.stringify(bad))
      expect(loadSaved(store)).toBeNull()
    }
    store.setItem(savedKey, JSON.stringify({ ...status, details: null, place: null }))
    expect(loadSaved(store)).toEqual({ ...status, details: null, place: null })
    store.setItem(savedKey, JSON.stringify({ ...status, notes: [{ id: 7 }] }))
    expect(loadSaved(store)).toBeNull()
    store.setItem(savedKey, JSON.stringify({ ...status, notes: [null] }))
    expect(loadSaved(store)).toBeNull()
    store.setItem(savedKey, 'null')
    expect(loadSaved(store)).toBeNull()
  })

  it('removes the saved status (F26)', () => {
    const store = memory()
    saveStatus(store, status)
    clearSaved(store)
    expect(store.items.has(savedKey)).toBe(false)
    expect(loadSaved(store)).toBeNull()
  })

  it('works with blocked storage, and saves nothing', () => {
    expect(() => saveStatus(blocked, status)).not.toThrow()
    expect(() => clearSaved(blocked)).not.toThrow()
    expect(loadSaved(blocked)).toBeNull()
  })
})
