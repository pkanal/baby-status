import { useCallback, useState } from 'react'
import { addParent } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'

/** "Add a parent" in setup and on People: pending while it runs, an inline error if it fails. */
export function useAddParent() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  /** Adds the email as a parent, then calls `onAdded` with the email as it is stored. */
  const add = useCallback((email: string, onAdded: (email: string) => void) => {
    const stored = email.trim().toLowerCase()
    setPending(true)
    setError(null)
    addParent(stored).then(
      () => {
        setPending(false)
        onAdded(stored)
      },
      (err: unknown) => {
        setPending(false)
        setError(errorText(err instanceof AppError ? err.code : 'unknown'))
      },
    )
  }, [])

  const clear = useCallback(() => setError(null), [])

  return { pending, error, add, clear }
}
