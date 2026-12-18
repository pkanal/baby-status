import { useCallback, useEffect, useState } from 'react'
import { join, setupOpen, type Joined } from '@/data/api'
import { accessToken, sessionEmail } from '@/data/auth'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { afterJoin, afterJoinError, openStep, type JoinStep } from './joinFlow'

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

/**
 * Join with the shared link, or sign in again with no secret. With a session it joins at once.
 * Otherwise the sign-in steps come first. The secret goes only to join() (F42).
 */
export function useJoin(secret: string | null) {
  const [step, setStep] = useState<JoinStep>('loading')
  const [error, setError] = useState<string | null>(null)
  // A failed join on the name step shows inline, so the typed name stays.
  const [nameError, setNameError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [email, setEmail] = useState('')
  const [joined, setJoined] = useState<Joined | null>(null)

  const attempt = useCallback(
    (name: string | null) => {
      if (name === null) setStep('loading')
      setPending(true)
      setNameError(null)
      join(secret, name).then(
        async (result) => {
          setPending(false)
          setJoined(result)
          const next = afterJoin(result)
          // The parent welcome shows the email that a parent added.
          if (next === 'welcome-parent') setEmail(await sessionEmail())
          setStep(next)
        },
        async (err: unknown) => {
          setPending(false)
          const code = codeOf(err)
          const next = afterJoinError(code)
          // The name step and the stop screens show the email.
          setEmail(await sessionEmail())
          if (next === 'name') {
            setStep('name')
          } else if (next === 'error' && name !== null) {
            setNameError(errorText(code))
          } else {
            setError(errorText(code))
            setStep(next)
          }
        },
      )
    },
    [secret],
  )

  const open = useCallback(() => {
    accessToken()
      .then(async (token) => {
        // Only the sign-in screen checks for a new copy. The shared link needs no check.
        const fresh = token === null && secret === null ? await setupOpen() : false
        const next = openStep(token !== null, fresh)
        if (next === 'join') attempt(null)
        else setStep(next)
      })
      .catch((err: unknown) => {
        setError(errorText(codeOf(err)))
        setStep('error')
      })
  }, [secret, attempt])

  useEffect(open, [open])

  return {
    step,
    error,
    nameError,
    pending,
    email,
    joined,
    /** After the code step: join with no name, so a person who has one skips the name step. */
    signedIn: useCallback(() => attempt(null), [attempt]),
    submitName: useCallback((name: string) => attempt(name.trim()), [attempt]),
    retry: useCallback(() => {
      setStep('loading')
      open()
    }, [open]),
  }
}
