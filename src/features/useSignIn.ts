import { useCallback, useState } from 'react'
import { auth } from '@/data/auth'
import { errorText } from '@/data/errors'
import { track } from '@/lib/track'
import { signInFailure } from './signIn'

type Step = 'email' | 'code'

/** An error to show: an optional title and its text, from errors.ts (F29). */
export type ShownError = { title: string | undefined; text: string }

function shown(code: string): ShownError {
  return { title: undefined, text: errorText(code) }
}

/** The email step: send a code. The code step comes next. */
export function useSignIn() {
  const [step, setStep] = useState<Step>('email')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<ShownError | null>(null)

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
    return true
  }, [])

  /** The email step: keep the name for later steps, and send the code. */
  const sendCode = useCallback(
    async (typedName: string, typedEmail: string) => {
      const to = typedEmail.trim()
      setName(typedName.trim())
      setEmail(to)
      if (await send(to)) setStep('code')
    },
    [send],
  )

  const back = useCallback(() => {
    setError(null)
    setStep('email')
  }, [])

  return { step, name, email, pending, error, sendCode, back }
}
