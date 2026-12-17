import { useCallback, useEffect, useState } from 'react'
import { claimSetup, saveSettings, setupOpen } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'

/** Where the person is in setup. `closed` means someone else is the first parent. */
export type SetupStep = 'loading' | 'error' | 'closed' | 'signin' | 'page' | 'stages'

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

/** The setup steps: check that setup is open, then make the signed-in person the first parent. */
export function useSetup() {
  const [step, setStep] = useState<SetupStep>('loading')
  const [error, setError] = useState<string | null>(null)
  const [you, setYou] = useState('')
  // True when the claim failed, so "Try again" claims again. Otherwise it checks setup_open again.
  const [claimFailed, setClaimFailed] = useState(false)
  // Saved values, so "Back" and the done step show them.
  const [settings, setSettings] = useState({ name: '', dueDate: '' })
  // A write in a step: its pending flag and the error it shows inline.
  const [pending, setPending] = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)

  const fail = useCallback((err: unknown, onClaim: boolean) => {
    setError(errorText(codeOf(err)))
    setClaimFailed(onClaim)
    setStep('error')
  }, [])

  const check = useCallback(() => {
    setupOpen().then(
      (open) => setStep(open ? 'signin' : 'closed'),
      (err: unknown) => fail(err, false),
    )
  }, [fail])

  useEffect(check, [check])

  /** After the code step: claim the page with the name from the email step. */
  const claim = useCallback(
    (name: string) => {
      setYou(name)
      setStep('loading')
      claimSetup(name).then(
        () => setStep('page'),
        (err: unknown) => (codeOf(err) === 'setup_closed' ? setStep('closed') : fail(err, true)),
      )
    },
    [fail],
  )

  /** Step 1: save the page name and the due date, then go to the stages. */
  const savePage = useCallback((name: string, dueDate: string) => {
    setPending(true)
    setStepError(null)
    saveSettings(name, dueDate).then(
      () => {
        setSettings({ name, dueDate })
        setPending(false)
        setStep('stages')
      },
      (err: unknown) => {
        setPending(false)
        setStepError(errorText(codeOf(err)))
      },
    )
  }, [])

  const retry = useCallback(() => {
    if (claimFailed) return claim(you)
    setStep('loading')
    check()
  }, [claimFailed, claim, you, check])

  return { step, loading: step === 'loading', error, you, settings, pending, stepError, claim, savePage, retry }
}
