import { useCallback, useState, type Dispatch, type SetStateAction } from 'react'
import { postUpdate } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'

type PostUpdate = {
  /** The text box that a stage move uses too. */
  text: string
  setText: Dispatch<SetStateAction<string>>
  /** Loads the status again. `true` means this person's own change, so it gives no "New update!" toast. */
  reload: (own: boolean) => Promise<void>
}

/**
 * A parent update with no stage move. `post` sends the text, then calls `reload` once, which is one
 * get_status() (F25), after a refused update too. A blank text sends nothing and gives an error.
 * `posted` counts the updates that went out. A refused update keeps its text.
 */
export function usePostUpdate({ text, setText, reload }: PostUpdate) {
  const [posting, setPosting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [posted, setPosted] = useState(0)

  const post = useCallback(() => {
    if (text.trim() === '') {
      setError(errorText('note_empty'))
      return
    }
    setPosting(true)
    setError(null)
    postUpdate(text)
      .then(
        () => {
          // Text that the person typed while the update went out stays.
          setText((now) => (now === text ? '' : now))
          return reload(true).then(() => setPosted((n) => n + 1))
        },
        (err: unknown) => {
          setError(errorText(err instanceof AppError ? err.code : 'unknown'))
          return reload(true)
        },
      )
      .finally(() => setPosting(false))
  }, [text, setText, reload])

  const clearError = useCallback(() => setError(null), [])

  return { post, posting, error, clearError, posted }
}
