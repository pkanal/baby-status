import { canMoveStage } from './moveStage'
import { addPage, type NoteCounts, type NotesPage, type NotesReply } from './notesLog'

export type NotesTab = 'all' | 'hidden'

/** The admin notes on screen. `page` is null while a tab loads its first page. */
export type AdminList = { tab: NotesTab; page: NotesPage | null; counts: NoteCounts }

/**
 * Who sees the admin notes: parents and helpers, until the page closes. `menu` is false for a
 * helper, because v1 gives helpers the guest home page and no People.
 */
export function adminNotesFor({ role, closed }: { role: string; closed: boolean }): { menu: boolean } | null {
  if (closed || !['parent', 'helper'].includes(role)) return null
  return { menu: canMoveStage(role) }
}

/** "All (120)" and "Hidden (2)". */
export function notesTabs({ total, hidden }: NoteCounts): { label: string; value: NotesTab }[] {
  return [
    { label: `All (${total})`, value: 'all' },
    { label: `Hidden (${hidden})`, value: 'hidden' },
  ]
}

/** The list with the next page of its tab. An empty first page sets the count of its tab to 0. */
export function withReply(list: AdminList, reply: NotesReply): AdminList {
  const none = list.tab === 'all' ? { total: 0, hidden: 0 } : { ...list.counts, hidden: 0 }
  return { ...list, page: addPage(list.page, reply), counts: reply.counts ?? (list.page === null ? none : list.counts) }
}

/**
 * The list after a note was hidden or shown again. "All" keeps the note in its place. "Hidden"
 * drops a note that guests can see again. A list that already has the change stays the same.
 */
export function withHidden(list: AdminList, id: number, hidden: boolean): AdminList {
  const { tab, page, counts } = list
  if (page?.notes.find((n) => n.id === id)?.hidden !== !hidden) return list
  const notes =
    tab === 'hidden' ? page.notes.filter((n) => n.id !== id) : page.notes.map((n) => (n.id === id ? { ...n, hidden } : n))
  return { ...list, page: { ...page, notes }, counts: { ...counts, hidden: counts.hidden + (hidden ? 1 : -1) } }
}

/**
 * The note whose button gets the focus after a change to the note `id`: the same note, or the one
 * that took its place when the note left the list. Null when no note is left.
 */
export function focusAfter({ tab, page }: AdminList, id: number): number | null {
  const notes = page?.notes ?? []
  if (tab === 'all') return id
  const next = notes.filter((n) => n.id !== id)
  return (next.find((n) => n.id < id) ?? next.at(-1))?.id ?? null
}

/** The button of a note, with a longer name for screen readers, because every row has one. */
export function hideButton({ by, hidden }: { by: string; hidden: boolean }): { text: string; name: string } {
  const text = hidden ? 'Show again' : 'Hide'
  return { text, name: `${text}: note from ${by}` }
}
