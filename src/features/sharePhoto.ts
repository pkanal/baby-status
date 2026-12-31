import { getStatus, removePhoto, saveDetails, savePhoto, type Photo, type Status } from '@/data/api'
import { deletePhoto, uploadPhoto } from '@/data/photo'
import { AppError } from '@/data/rpc'
import { adminNotesFor } from './adminNotes'
import { noDetails, type ReadDetails } from './detailsForm'
import { moveTarget } from './moveStage'

/**
 * Who can open the details form: parents and helpers, at the last stage, until the page closes.
 * `menu` is false for a helper, because v1 gives helpers no admin menu.
 */
export function detailsFor(status: Status): { menu: boolean } | null {
  return moveTarget(status.stages, status.current, 'next') === undefined ? adminNotesFor(status) : null
}

/** Deletes a file that the page no longer shows. If this fails, the file stays, and nobody sees it. */
function drop(path: string): void {
  deletePhoto(path).catch(() => undefined)
}

/**
 * Puts the photo and its description on the page. `picked` is a new photo, or null to keep the
 * saved one. The new file goes up first and the old file goes last, so the page never names a
 * file that is not there.
 */
export async function sharePhoto(picked: Blob | null, saved: Photo | null, alt: string): Promise<void> {
  if (picked === null) {
    if (saved !== null) await savePhoto({ path: saved.path, alt })
    return
  }
  const path = await uploadPhoto(picked)
  let old: string | null
  try {
    old = await savePhoto({ path, alt })
  } catch (err: unknown) {
    // A lost reply looks like a failed save. So ask the page before the new file goes, because it
    // can be on the page already. With no answer, the file stays.
    const shown = await getStatus().then((status) => status.photo?.path ?? '', () => null)
    if (shown !== path) {
      if (shown !== null) drop(path)
      throw err
    }
    old = saved?.path ?? null
  }
  if (old !== null) drop(old)
}

/**
 * Shares the whole form. The details go first: the call is small, and a second one with the same
 * values is safe. So when it fails, nothing is uploaded. Then the photo goes. `onDetails` runs
 * between them, so a retry after a failed photo sends only the photo. A part with no change sends nothing.
 */
export async function shareForm(
  next: ReadDetails & { picked: Blob | null; alt: string },
  saved: { details: Status['details']; place: Status['place']; photo: Photo | null },
  onDetails: () => void,
): Promise<void> {
  // Both sides come from this app with their keys in one order. A difference costs one more safe save.
  if (JSON.stringify([next.details, next.place]) !== JSON.stringify([saved.details ?? noDetails, saved.place])) {
    await saveDetails(next.details, next.place)
    onDetails()
  }
  if (next.picked !== null || (saved.photo !== null && next.alt.trim() !== saved.photo.alt)) await sharePhoto(next.picked, saved.photo, next.alt)
}

/** Takes the photo off the page, then deletes its file. */
export async function unsharePhoto(saved: Photo): Promise<void> {
  // No old path means that the photo is off the page already, for example after a lost reply.
  drop((await removePhoto()) ?? saved.path)
}

/** The code of an error, and the size of a photo that is too big, for errorText(). */
export function failure(err: unknown): [code: string, sizeMb?: number] {
  return err instanceof AppError ? [err.code, err.sizeMb] : ['unknown']
}
