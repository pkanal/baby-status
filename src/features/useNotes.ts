import { useCallback, useState } from 'react'
import { postNote } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'

/**
 * A new note on the status page. `post` sends the text, then calls `reload` once, which is one
 * get_status() (F25), after a refused note too. `posted` counts the notes that went out, so the
 * screen can show a toast for each one. A refused note keeps its text.
 */
export function useNotes(reload: () => Promise<void>) {
  const [text, setText] = useState('')
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [posted, setPosted] = useState(0)

  const post = useCallback(() => {
    setPosting(true)
    setError(null)
    postNote(text)
      .then(
        () => {
          // Text that the person typed while the note went out stays.
          setText((now) => (now === text ? '' : now))
          return reload().then(() => setPosted((n) => n + 1))
        },
        (err: unknown) => {
          setError(errorText(err instanceof AppError ? err.code : 'unknown'))
          return reload()
        },
      )
      .finally(() => setPosting(false))
  }, [text, reload])

  return { text, setText, post, posting, error, posted }
}
