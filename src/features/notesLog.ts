import type { listNotes } from '@/data/api'
import { noteCountText } from './noteTime'

/** One reply of list_notes. */
export type NotesReply = Awaited<ReturnType<typeof listNotes>>
/** A note in the full log. Only an admin gets one with `hidden` true. */
export type LogNote = NotesReply['notes'][number]
/** How many notes the reader can see in all, and how many of them are hidden. */
export type NoteCounts = NonNullable<NotesReply['counts']>

/** The notes on screen, newest first, and how many older notes the page has. */
export type NotesPage = { notes: LogNote[]; older: number }

/** The notes on screen with the next page after them. `shown` is null before the first page. */
export function addPage(shown: NotesPage | null, next: NotesPage): NotesPage {
  return { notes: [...(shown?.notes ?? []), ...next.notes], older: next.older }
}

/** The cursor for the next page: the id of the oldest note on screen, or null for the first page. */
export function nextCursor(shown: NotesPage | null): number | null {
  return shown?.notes.at(-1)?.id ?? null
}

/** The most notes that list_notes() gives in one page. */
const pageSize = 50

/**
 * "120 notes, newest first. 50 at a time.", or "12 notes, newest first." when they all fit on one
 * page. The count holds the notes on screen and the older ones.
 */
export function logSubtitle({ notes, older }: NotesPage): string {
  const count = notes.length + older
  const line = `${noteCountText(count)}, newest first.`
  return count > pageSize ? `${line} ${pageSize} at a time.` : line
}

/** "Load more (70 older)", or null when no older notes are left. */
export function loadMoreText({ older }: NotesPage): string | null {
  return older > 0 ? `Load more (${older} older)` : null
}
