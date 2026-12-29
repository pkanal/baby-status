import { useCallback, useEffect, useState } from 'react'
import { listNotes } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { addPage, nextCursor, type NotesPage } from './notesLog'

/** `loadedAt` is when the newest page came, in ms, for the note times. */
type LogData = NotesPage & { loadedAt: number }

/**
 * The full notes log, 50 at a time. It calls list_notes() on open and on `more` only, never on a
 * timer. A person with no access goes home (`home`), where the status page says why.
 */
export function useNotesLog() {
  const [data, setData] = useState<LogData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [home, setHome] = useState(false)

  const load = useCallback((shown: LogData | null) => {
    listNotes(nextCursor(shown))
      .then((next) => setData({ ...addPage(shown, next), loadedAt: Date.now() }))
      .catch((err: unknown) => {
        const code = err instanceof AppError ? err.code : 'unknown'
        if (code === 'no_access') setHome(true)
        else setError(errorText(code))
      })
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => load(null), [load])

  /** Loads the next 50, or the first 50 again after an error on open. */
  const more = useCallback(() => {
    setLoading(true)
    setError(null)
    load(data)
  }, [load, data])

  return { data, loading, error, home, more }
}
