import { useCallback, useEffect, useState } from 'react'
import { checkEmail } from '@/data/api'
import { auth } from '@/data/auth'
import { errorText, errorTitle } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { track } from '@/lib/track'
import { failedReason, resendWait, signInFailure } from './signIn'

/** `removed` means check_email() refused the email, so no code went out. */
type Step = 'email' | 'code' | 'removed'

/** An error to show: an optional title and its text, from errors.ts (F29). */
export type ShownError = { title: string | undefined; text: string }

function shown(code: string): ShownError {
  return { title: errorTitle(code), text: errorText(code) }
}

/** The email and code steps: send a code, check it, send a new one. The session starts after the code. */
export function useSignIn() {
  const [step, setStep] = useState<Step>('email')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [sentAt, setSentAt] = useState(0)
  const [now, setNow] = useState(Date.now)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<ShownError | null>(null)

  // The resend countdown needs a new render each second, only on the code step.
  useEffect(() => {
    if (step !== 'code') return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [step])

  const send = useCallback(async (to: string) => {
    setPending(true)
    setError(null)
    const { error: err } = await auth.signInWithOtp({ email: to, options: { shouldCreateUser: true } })
    setPending(false)
    if (err !== null) {
      setError(shown(signInFailure(err, 0, 0)))
      return false
    }
    track('signin_code_requested', {})
    const at = Date.now()
    setSentAt(at)
    setNow(at)
    return true
  }, [])

  /**
   * The email step: keep the name for later steps, and send the code. With `check`, it asks
   * check_email() first, and a removed email gets no code.
   */
  const sendCode = useCallback(
    async (typedName: string, typedEmail: string, check = false) => {
      const to = typedEmail.trim()
      setName(typedName.trim())
      setEmail(to)
      if (check) {
        setPending(true)
        setError(null)
        const answer = await checkEmail(to).catch((err: unknown) => err)
        setPending(false)
        if (answer !== 'ok') {
          if (answer === 'removed') setStep('removed')
          else setError(shown(answer instanceof AppError ? answer.code : 'unknown'))
          return
        }
      }
      if (await send(to)) setStep('code')
    },
    [send],
  )

  const resend = useCallback(() => void send(email), [send, email])

  /** The code step. True once the session starts. */
  const verify = useCallback(
    async (code: string): Promise<boolean> => {
      setPending(true)
      setError(null)
      const { error: err } = await auth.verifyOtp({ email, token: code, type: 'email' })
      setPending(false)
      if (err === null) return true
      const at = Date.now()
      const failure = signInFailure(err, sentAt, at)
      const reason = failedReason(failure)
      if (reason !== null) track('signin_failed', { reason })
      setNow(at)
      setError(shown(failure))
      return false
    },
    [email, sentAt],
  )

  const back = useCallback(() => {
    setError(null)
    setStep('email')
  }, [])

  const clearError = useCallback(() => setError(null), [])

  return { step, name, email, pending, error, wait: resendWait(sentAt, now), sendCode, verify, resend, back, clearError }
}
