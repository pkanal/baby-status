import { useCallback, useEffect, useState } from 'react'
import { claimSetup, finishSetup, saveSettings, saveStages, setupOpen } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { addStage, defaultStages, minStages, moveStage, removeStage, renameStage, toItems, toLabels } from './stageList'

/** Where the person is in setup. `closed` means someone else is the first parent. */
export type SetupStep = 'loading' | 'error' | 'closed' | 'signin' | 'page' | 'stages' | 'done'

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

/** The setup steps: check that setup is open, claim it, save the page and stages, and finish. */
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
  const [stages, setStages] = useState(() => toItems(defaultStages))
  const [secret, setSecret] = useState('')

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

  /** Runs one write in a step: pending while it runs, an inline error if it fails. */
  const write = useCallback((run: () => Promise<void>, then: () => void) => {
    setPending(true)
    setStepError(null)
    run().then(
      () => {
        setPending(false)
        then()
      },
      (err: unknown) => {
        setPending(false)
        setStepError(errorText(codeOf(err)))
      },
    )
  }, [])

  /** Step 1: save the page name and the due date, then go to the stages. */
  const savePage = useCallback(
    (name: string, dueDate: string) => {
      write(
        () => saveSettings(name, dueDate),
        () => {
          setSettings({ name, dueDate })
          setStep('stages')
        },
      )
    },
    [write],
  )

  /** Step 2: save the stages, then finish setup and keep the first shared link secret. */
  const saveStageList = useCallback(() => {
    write(
      async () => {
        await saveStages(toLabels(stages))
        setSecret(await finishSetup())
      },
      () => setStep('done'),
    )
  }, [write, stages])

  const back = useCallback(() => {
    setStepError(null)
    setStep('page')
  }, [])

  const edit = {
    rename: useCallback((i: number, label: string) => setStages((list) => renameStage(list, i, label)), []),
    move: useCallback((i: number, by: -1 | 1) => setStages((list) => moveStage(list, i, by)), []),
    remove: useCallback((i: number) => setStages((list) => removeStage(list, i)), []),
    add: useCallback((label: string) => setStages((list) => addStage(list, label)), []),
  }

  const retry = useCallback(() => {
    if (claimFailed) return claim(you)
    setStep('loading')
    check()
  }, [claimFailed, claim, you, check])

  return {
    step,
    loading: step === 'loading',
    error,
    you,
    settings,
    stages,
    labels: toLabels(stages),
    secret,
    canRemove: stages.length > minStages,
    pending,
    stepError,
    claim,
    savePage,
    saveStageList,
    back,
    edit,
    retry,
  }
}
