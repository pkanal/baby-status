import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Status } from '@/data/api'

const calls: string[] = []
const [text, at] = ['', '2030-01-01T10:00:00Z']
const status: Status = {
  changeId: 2, notesChangedAt: at, pageName: 'Baby Bean', dueDate: text, stages: ['Waiting', 'Baby is here!'], current: 1,
  stage: 'Baby is here!', note: text, changedAt: at, changedBy: text, you: text, role: 'parent', arrivedAt: at, closed: false,
  notes: [], noteCount: 0, updateBy: text, updateBody: text, updateAt: text, photo: null, details: null, place: null,
}

vi.mock('@/data/photo', () => ({ uploadPhoto: vi.fn(), deletePhoto: vi.fn() }))
vi.mock('@/data/api', () => ({ getStatus: vi.fn(), savePhoto: vi.fn(), removePhoto: vi.fn(), saveDetails: vi.fn() }))

const { deletePhoto, uploadPhoto } = await import('@/data/photo')
const { getStatus, removePhoto, saveDetails, savePhoto } = await import('@/data/api')
const { AppError } = await import('@/data/rpc')
const { detailsFor, failure, shareForm, sharePhoto, unsharePhoto } = await import('./sharePhoto')

const file = new Blob(['jpeg'])
const saved = { path: 'old.jpg', alt: 'Asleep' }

beforeEach(() => {
  calls.length = 0
  vi.mocked(uploadPhoto).mockImplementation(async () => (calls.push('upload'), 'new.jpg'))
  vi.mocked(savePhoto).mockImplementation(async ({ path }) => (calls.push(`save ${path}`), path === 'old.jpg' ? null : 'old.jpg'))
  vi.mocked(deletePhoto).mockImplementation(async (path) => void calls.push(`delete ${path}`))
  vi.mocked(removePhoto).mockImplementation(async () => (calls.push('remove'), 'old.jpg'))
  vi.mocked(saveDetails).mockImplementation(async () => void calls.push('details'))
  vi.mocked(getStatus).mockImplementation(async () => status)
})

describe('sharePhoto', () => {
  it('uploads the new file, saves it, then deletes the old file', async () => {
    await sharePhoto(file, saved, 'Awake')
    expect(calls).toEqual(['upload', 'save new.jpg', 'delete old.jpg'])
    expect(savePhoto).toHaveBeenLastCalledWith({ path: 'new.jpg', alt: 'Awake' })
  })

  it('deletes nothing for the first photo, and for a change of only the description', async () => {
    vi.mocked(savePhoto).mockResolvedValueOnce(null)
    await sharePhoto(file, null, 'Awake')
    await sharePhoto(null, saved, 'Awake')
    expect(calls).toEqual(['upload', 'save old.jpg'])
  })

  it('saves nothing when the upload fails', async () => {
    vi.mocked(uploadPhoto).mockRejectedValueOnce(new AppError('network'))
    await expect(sharePhoto(file, saved, 'Awake')).rejects.toMatchObject({ code: 'network' })
    expect(calls).toEqual([])
  })

  it('deletes the new file when the save fails, and gives the error of the save', async () => {
    vi.mocked(savePhoto).mockRejectedValueOnce(new AppError('closed'))
    vi.mocked(getStatus).mockResolvedValueOnce({ ...status, photo: saved })
    await expect(sharePhoto(file, saved, 'Awake')).rejects.toMatchObject({ code: 'closed' })
    expect(calls).toEqual(['upload', 'delete new.jpg'])
  })

  it('counts as saved when only the reply was lost', async () => {
    vi.mocked(savePhoto).mockRejectedValueOnce(new AppError('network'))
    vi.mocked(getStatus).mockResolvedValueOnce({ ...status, photo: { path: 'new.jpg', alt: 'Awake' } })
    await sharePhoto(file, saved, 'Awake')
    expect(calls).toEqual(['upload', 'delete old.jpg'])
  })

  it('keeps the new file when nobody can say if the save worked', async () => {
    vi.mocked(savePhoto).mockRejectedValueOnce(new AppError('network'))
    vi.mocked(getStatus).mockRejectedValueOnce(new AppError('network'))
    await expect(sharePhoto(file, saved, 'Awake')).rejects.toMatchObject({ code: 'network' })
    expect(calls).toEqual(['upload'])
  })

  it('gives no error when only the delete of the old file fails', async () => {
    vi.mocked(deletePhoto).mockRejectedValue(new AppError('network'))
    await expect(sharePhoto(file, saved, 'Awake')).resolves.toBeUndefined()
    await expect(unsharePhoto(saved)).resolves.toBeUndefined()
  })
})

describe('shareForm', () => {
  const details = { name: 'Robin', weightOz: 116, bornOn: null, bornAt: null, sun: null, moon: null, rising: null }
  const place = { name: 'Toronto', lat: 43.65, lng: -79.38, timeZone: 'America/Toronto' }
  const next = { details, place, picked: file, alt: 'Awake' }
  const before = { details: null, place, photo: saved }
  const onDetails = () => void calls.push('kept')

  it('saves the details first, then the photo', async () => {
    await shareForm(next, before, onDetails)
    expect(calls).toEqual(['details', 'kept', 'upload', 'save new.jpg', 'delete old.jpg'])
    expect(saveDetails).toHaveBeenLastCalledWith(details, place)
  })

  it('uploads nothing when the details fail', async () => {
    vi.mocked(saveDetails).mockRejectedValueOnce(new AppError('network'))
    await expect(shareForm(next, before, onDetails)).rejects.toMatchObject({ code: 'network' })
    expect(calls).toEqual([])
  })

  it('sends only the photo again after a failed photo', async () => {
    vi.mocked(uploadPhoto).mockRejectedValueOnce(new AppError('network'))
    await expect(shareForm(next, before, onDetails)).rejects.toMatchObject({ code: 'network' })
    await shareForm(next, { ...before, details }, onDetails)
    expect(calls).toEqual(['details', 'kept', 'upload', 'save new.jpg', 'delete old.jpg'])
  })

  it('sends only what changed', async () => {
    await shareForm({ ...next, picked: null, alt: ' Asleep ' }, before, onDetails)
    expect(calls).toEqual(['details', 'kept'])
    calls.length = 0
    await shareForm({ ...next, picked: null }, { ...before, details }, onDetails)
    await shareForm({ ...next, picked: null, alt: '' }, { details, place, photo: null }, onDetails)
    expect(calls).toEqual(['save old.jpg'])
  })
})

describe('unsharePhoto', () => {
  it('takes the photo off the page, then deletes the file', async () => {
    await unsharePhoto(saved)
    expect(calls).toEqual(['remove', 'delete old.jpg'])
  })

  it('deletes the file also when the photo was off the page already', async () => {
    vi.mocked(removePhoto).mockResolvedValueOnce(null)
    await unsharePhoto(saved)
    expect(calls).toEqual(['delete old.jpg'])
  })

  it('deletes nothing when the server refuses', async () => {
    vi.mocked(removePhoto).mockRejectedValueOnce(new AppError('closed'))
    await expect(unsharePhoto(saved)).rejects.toMatchObject({ code: 'closed' })
    expect(calls).toEqual([])
  })
})

it('detailsFor lets in parents and helpers, at the last stage of an open page', () => {
  expect(detailsFor(status)).toEqual({ menu: true })
  expect(detailsFor({ ...status, role: 'helper' })).toEqual({ menu: false })
  expect(detailsFor({ ...status, role: 'guest' })).toBeNull()
  expect(detailsFor({ ...status, current: 0 })).toBeNull()
  expect(detailsFor({ ...status, closed: true })).toBeNull()
})

it('failure gives the code, and the size of a photo that is too big', () => {
  expect(failure(new AppError('photo_too_big', 26))).toEqual(['photo_too_big', 26])
  expect(failure(new TypeError('boom'))).toEqual(['unknown'])
})
