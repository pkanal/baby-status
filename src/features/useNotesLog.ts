import { useCallback, useEffect, useState } from 'react'
import { getStatus, listNotes } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { adminNotesFor } from './adminNotes'
import { addPage, nextCursor, type NoteCounts, type NotesPage } from './notesLog'
import { noteCountText } from './noteTime'

/** What the admin view starts with. `menu` is false for a helper, who gets the guest way back. */
export type AdminStart = { menu: boolean; pageName: string; you: string; counts: NoteCounts }

/** `loadedAt` is when the newest page came, in ms, for the note times. `admin` is null for a guest. */
export type LogData = NotesPage & { loadedAt: number; admin: AdminStart | null }

/**
 * The full notes log, 50 at a time. On open it calls get_status() for the role, and list_notes().
 * `more` calls list_notes() again. Nothing runs on a timer. A person with no access goes home
 * (`home`), where the status page says why.
 */
export function useNotesLog() {
  const [data, setData] = useState<LogData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [home, setHome] = useState(false)

  const load = useCallback((shown: LogData | null) => {
    const open = async () => {
      const [status, first] = await Promise.all([getStatus(), listNotes(null)])
      const view = adminNotesFor(status)
      const counts = first.counts ?? { total: 0, hidden: 0 }
      return { ...addPage(null, first), admin: view === null ? null : { ...view, pageName: status.pageName, you: status.you, counts } }
    }
    const next = shown === null ? open() : listNotes(nextCursor(shown)).then((page) => ({ ...addPage(shown, page), admin: shown.admin }))
    next
      .then((page) => setData({ ...page, loadedAt: Date.now() }))
      .catch((err: unknown) => {
        const code = err instanceof AppError ? err.code : 'unknown'
        if (code === 'no_access') setHome(true)
        else setError(errorText(code))
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => load(null), [load])

  /** Loads the next 50, or starts again after an error on open. */
  const more = useCallback(() => {
    setLoading(true)
    setError(null)
    load(data)
  }, [load, data])

  // The notes on screen and the older ones, so the count stays the same after "Load more".
  const count = data === null ? '' : noteCountText(data.notes.length + data.older)
  return { data, count, loading, error, home, more }
}
