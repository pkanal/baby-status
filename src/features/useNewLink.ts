import { useCallback, useReducer } from 'react'
import { makeNewLink } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { newLinkStep, noNewLink, topSecret } from './newLink'

/**
 * "Make a new link" on People: the confirm, make_new_link, and the new link dialog. `make` calls
 * `onFailed` with the error text when make_new_link fails. `top(loaded)` is the secret for the top part.
 */
export function useNewLink() {
  const [state, send] = useReducer(newLinkStep, noNewLink)

  const make = useCallback((onFailed: (text: string) => void) => {
    send({ type: 'make' })
    makeNewLink().then(
      (secret) => send({ type: 'made', secret }),
      (err: unknown) => {
        send({ type: 'failed' })
        onFailed(errorText(err instanceof AppError ? err.code : 'unknown'))
      },
    )
  }, [])

  return {
    confirming: state.step === 'confirm',
    ready: state.step === 'ready',
    made: state.made,
    top: (loaded: string) => topSecret(state, loaded),
    ask: () => send({ type: 'ask' }),
    cancel: () => send({ type: 'cancel' }),
    make,
    done: () => send({ type: 'done' }),
  }
}
