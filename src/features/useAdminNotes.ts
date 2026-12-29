import { useCallback, useRef, useState } from 'react'
import { getStatus, listNotes, setNoteHidden } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { focusAfter, notesTabs, withHidden, withReply, type AdminList, type NotesTab } from './adminNotes'
import { loadMoreText, nextCursor, type LogNote, type NoteCounts, type NotesPage } from './notesLog'
import { saveStatus } from './savedStatus'

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

/**
 * The admin notes: 2 tabs, and "Hide" or "Show again" on each note. It starts with the first page
 * of "All". Each tab change loads that tab again. An admin who lost access goes home (`home`).
 */
export function useAdminNotes(first: NotesPage & { loadedAt: number; counts: NoteCounts }) {
  const [list, setList] = useState<AdminList>({ tab: 'all', page: { notes: first.notes, older: first.older }, counts: first.counts })
  const [loadedAt, setLoadedAt] = useState(first.loadedAt)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [home, setHome] = useState(false)
  /** The ids of the notes whose change is on its way. */
  const [changing, setChanging] = useState<readonly number[]>([])
  /** The note whose button gets the focus after a change. Each change gives a new object. */
  const [focus, setFocus] = useState<{ id: number | null } | null>(null)
  // The newest load, so a slow reply for the other tab changes nothing.
  const newest = useRef(0)

  const load = useCallback((tab: NotesTab, page: NotesPage | null) => {
    newest.current += 1
    const mine = newest.current
    const current = () => mine === newest.current
    setLoading(true)
    setError(null)
    listNotes(nextCursor(page), tab === 'hidden')
      .then((reply) => {
        if (!current()) return
        setList((old) => withReply(old, reply))
        setLoadedAt(Date.now())
      })
      .catch((err: unknown) => {
        if (codeOf(err) === 'no_access') setHome(true)
        else if (current()) setError(errorText(codeOf(err)))
      })
      .finally(() => {
        if (current()) setLoading(false)
      })
  }, [])

  const setTab = useCallback(
    (tab: NotesTab) => {
      setList((old) => ({ ...old, tab, page: null }))
      load(tab, null)
    },
    [load],
  )

  /** Loads the next 50 of the tab, or its first 50 again after an error. */
  const more = useCallback(() => load(list.tab, list.page), [load, list])

  /** Hides a note, or shows a hidden one again. Resolves to an error text, or null when it worked. */
  const toggle = useCallback(
    async ({ id, hidden }: LogNote): Promise<string | null> => {
      setChanging((ids) => [...ids, id])
      try {
        await setNoteHidden(id, !hidden)
        setList((old) => withHidden(old, id, !hidden))
        setFocus({ id: focusAfter(list, id) })
        return null
      } catch (err: unknown) {
        if (codeOf(err) === 'no_access') setHome(true)
        return errorText(codeOf(err))
      } finally {
        setChanging((ids) => ids.filter((other) => other !== id))
        // F25: one get_status(), so Home opens with no note that is hidden now. Without it, Home
        // still loads the change on its own check, so a failure needs no error.
        getStatus().then((status) => saveStatus(localStorage, status), () => undefined)
      }
    },
    [list],
  )

  return {
    ...list,
    tabs: notesTabs(list.counts),
    moreText: list.page === null ? null : loadMoreText(list.page),
    loadedAt,
    loading,
    error,
    home,
    changing,
    focus,
    setTab,
    more,
    toggle,
  }
}
