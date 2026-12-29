import type { Note } from '@/data/api'
import { noteCountText } from './noteTime'

/** The notes on screen, newest first, and how many older notes the page has. */
export type NotesPage = { notes: Note[]; older: number }

/** The notes on screen with the next page after them. `shown` is null before the first page. */
export function addPage(shown: NotesPage | null, next: NotesPage): NotesPage {
  return { notes: [...(shown?.notes ?? []), ...next.notes], older: next.older }
}

/** The cursor for the next page: the id of the oldest note on screen, or null for the first page. */
export function nextCursor(shown: NotesPage | null): number | null {
  return shown?.notes.at(-1)?.id ?? null
}

/** "120 notes, newest first. 50 at a time." The count holds the notes on screen and the older ones. */
export function logSubtitle({ notes, older }: NotesPage): string {
  return `${noteCountText(notes.length + older)}, newest first. 50 at a time.`
}

/** "Load more (70 older)", or null when no older notes are left. */
export function loadMoreText({ older }: NotesPage): string | null {
  return older > 0 ? `Load more (${older} older)` : null
}
