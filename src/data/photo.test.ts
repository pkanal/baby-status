import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth', () => ({ accessToken: vi.fn(async () => 'test-token') }))

const { deletePhoto, loadPhoto, shrinkPhoto, uploadPhoto } = await import('./photo')

const mb = 1024 * 1024

/** A file with a size and no real bytes, so the test makes no 25 MB file. */
function photoFile(size: number): File {
  const file = new File(['x'], 'photo.jpg', { type: 'image/jpeg' })
  Object.defineProperty(file, 'size', { value: size })
  return file
}

/** A fake browser: a photo of this size in pixels, and a canvas whose JPEG has `bytes(quality)` bytes. */
function fakeBrowser(width: number, height: number, bytes: (quality: number) => number = () => 1000) {
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({ fillRect: vi.fn(), drawImage: vi.fn() }),
    toBlob: vi.fn((done: (blob: Blob) => void, type: string, quality: number) => done(new Blob([new Uint8Array(bytes(quality))], { type }))),
  }
  vi.stubGlobal('createImageBitmap', vi.fn(async () => ({ width, height, close: vi.fn() })))
  vi.stubGlobal('document', { createElement: () => canvas })
  return canvas
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('shrinkPhoto', () => {
  it('refuses a file over 25 MB before it reads it, and gives its size', async () => {
    fakeBrowser(4000, 3000)
    await expect(shrinkPhoto(photoFile(25 * mb + 1))).rejects.toMatchObject({ code: 'photo_too_big', sizeMb: 26 })
    expect(createImageBitmap).not.toHaveBeenCalled()
    await expect(shrinkPhoto(photoFile(25 * mb))).resolves.toBeInstanceOf(Blob)
  })

  it('refuses a file that the browser cannot read', async () => {
    vi.stubGlobal('createImageBitmap', vi.fn().mockRejectedValue(new Error('The source image could not be decoded.')))
    await expect(shrinkPhoto(photoFile(100))).rejects.toMatchObject({ code: 'photo_unreadable' })
  })

  it.each([
    [4000, 3000, 1600, 1200],
    [3000, 4000, 1200, 1600],
    [1000, 800, 1000, 800],
  ])('turns %i x %i px into %i x %i px', async (width, height, newWidth, newHeight) => {
    const canvas = fakeBrowser(width, height)
    const photo = await shrinkPhoto(photoFile(12 * mb))
    expect([canvas.width, canvas.height]).toEqual([newWidth, newHeight])
    expect(photo.type).toBe('image/jpeg')
    expect(canvas.toBlob).toHaveBeenCalledTimes(1)
  })

  it('lowers the quality until the photo is at most 1 MB', async () => {
    const canvas = fakeBrowser(4000, 3000, (quality) => (quality > 0.6 ? mb + 1 : mb))
    expect((await shrinkPhoto(photoFile(12 * mb))).size).toBe(mb)
    expect(canvas.toBlob.mock.calls.map(([, , quality]) => quality)).toEqual([0.85, 0.7, 0.5])
  })

  it('gives an error when no quality makes the photo small enough', async () => {
    fakeBrowser(4000, 3000, () => mb + 1)
    await expect(shrinkPhoto(photoFile(12 * mb))).rejects.toMatchObject({ code: 'unknown' })
  })
})

describe('the Storage API calls', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn(async () => new Response('jpeg'))))

  /** The method, the address and the headers of the one call. */
  function sent() {
    const [address, init] = vi.mocked(fetch).mock.calls[0] ?? []
    return { address: address instanceof Request ? address.url : String(address), method: init?.method, headers: new Headers(init?.headers), body: init?.body }
  }

  it('uploads with the sign-in token and the content type, and returns the path', async () => {
    const photo = new Blob(['jpeg'], { type: 'image/jpeg' })
    const path = await uploadPhoto(photo)
    expect(path).toMatch(/^[0-9a-f-]{36}\.jpg$/)
    const { address, method, headers, body } = sent()
    expect(address).toMatch(/\/storage\/v1\/object\/photos\/[0-9a-f-]{36}\.jpg$/)
    expect(address.endsWith(path)).toBe(true)
    expect(method).toBe('POST')
    expect(headers.get('authorization')).toBe('Bearer test-token')
    expect(headers.get('content-type')).toBe('image/jpeg')
    expect(body).toBe(photo)
  })

  it('loads with the sign-in token, never from a public or signed address', async () => {
    expect(await loadPhoto('a.jpg')).toMatch(/^blob:/)
    const { address, method, headers } = sent()
    expect(address).toMatch(/\/storage\/v1\/object\/authenticated\/photos\/a\.jpg$/)
    expect(method).toBe('GET')
    expect(headers.get('authorization')).toBe('Bearer test-token')
  })

  it('deletes one photo', async () => {
    await deletePhoto('a.jpg')
    const { address, method } = sent()
    expect(address).toMatch(/\/storage\/v1\/object\/photos\/a\.jpg$/)
    expect(method).toBe('DELETE')
  })

  it('gives an error when the server refuses or the phone is offline', async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response('{}', { status: 400 }))
    await expect(uploadPhoto(new Blob())).rejects.toMatchObject({ code: 'unknown' })
    vi.mocked(fetch).mockRejectedValueOnce(new TypeError('Failed to fetch'))
    await expect(loadPhoto('a.jpg')).rejects.toMatchObject({ code: 'network' })
  })
})
