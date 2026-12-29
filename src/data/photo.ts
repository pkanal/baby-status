import { accessToken } from './auth'
import { AppError } from './rpc'

const url = import.meta.env.VITE_SUPABASE_URL ?? ''
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''

const mb = 1024 * 1024
/** The largest file that a person can pick. */
const maxPicked = 25 * mb
/** The largest file to upload. The bucket refuses files over 2 MB, so this stays well below. */
const maxUpload = mb
/** The long edge of the uploaded photo, in pixels. */
const longEdge = 1600
/** The first one is almost always small enough. The others are for a photo full of fine detail. */
const qualities = [0.85, 0.7, 0.5, 0.3]

/**
 * Makes a photo small enough to upload: a JPEG with a long edge of at most 1600 px. The browser turns
 * the photo upright when it reads it. The new file holds only the pixels, so it has no GPS data.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  // Rounded up, so the text never says "This photo is 25 MB" for a file just over the limit.
  if (file.size > maxPicked) throw new AppError('photo_too_big', Math.ceil(file.size / mb))
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new AppError('photo_unreadable')
  })
  const scale = Math.min(1, longEdge / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context = canvas.getContext('2d')
  if (context === null) throw new AppError('unknown')
  // A JPEG has no see-through pixels. Without this, the see-through parts of a PNG turn black.
  context.fillStyle = 'white'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.imageSmoothingQuality = 'high'
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return smallJpeg(canvas)
}

/** The canvas as a JPEG, at the best quality that is small enough. */
async function smallJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  for (const quality of qualities) {
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    if (blob !== null && blob.size <= maxUpload) return blob
  }
  throw new AppError('unknown')
}

/** Uploads a photo from shrinkPhoto() and returns its path in the bucket. */
export async function uploadPhoto(photo: Blob): Promise<string> {
  const path = `${crypto.randomUUID()}.jpg`
  await storage('POST', `photos/${path}`, photo)
  return path
}

/** Loads a photo and returns a blob: address for an <img>. The caller revokes it with URL.revokeObjectURL. */
export async function loadPhoto(path: string): Promise<string> {
  const res = await storage('GET', `authenticated/photos/${path}`)
  const photo = await res.blob().catch(() => {
    throw new AppError('network')
  })
  return URL.createObjectURL(photo)
}

/** Deletes a photo from the bucket. */
export async function deletePhoto(path: string): Promise<void> {
  await storage('DELETE', `photos/${path}`)
}

/** Calls the Storage API with the person's sign-in token. The policies on the bucket decide who can do what. */
async function storage(method: 'GET' | 'POST' | 'DELETE', object: string, photo?: Blob): Promise<Response> {
  const token = await accessToken()
  let res: Response
  try {
    res = await fetch(`${url}/storage/v1/object/${object}`, {
      method,
      headers: {
        apikey: key,
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
        ...(photo === undefined ? {} : { 'Content-Type': 'image/jpeg' }),
      },
      body: photo,
    })
  } catch {
    throw new AppError('network')
  }
  if (!res.ok) throw new AppError('unknown')
  return res
}
