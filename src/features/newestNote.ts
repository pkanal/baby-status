import type { Status } from '@/data/api'

/** The one parent note next to the stage. `kind` says where it came from. */
export type NewestNote = { by: string; text: string; kind: 'move' | 'update' }

/**
 * The newest update when it is newer than the newest stage move, otherwise the note of that move.
 * Null when that move has no note, so an update from an earlier stage never shows next to a new one.
 */
export function newestNote(status: Pick<Status, 'note' | 'changedAt' | 'changedBy' | 'updateBy' | 'updateBody' | 'updateAt'>): NewestNote | null {
  if (status.updateAt !== '' && Date.parse(status.updateAt) > Date.parse(status.changedAt)) {
    return { by: status.updateBy, text: status.updateBody, kind: 'update' }
  }
  return status.note === '' ? null : { by: status.changedBy, text: status.note, kind: 'move' }
}
