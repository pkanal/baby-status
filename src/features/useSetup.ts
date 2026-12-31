import { useCallback, useEffect, useState } from 'react'
import { claimSetup, finishSetup, saveSettings, saveStages, setupOpen } from '@/data/api'
import { accessToken } from '@/data/auth'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { keepPlaceErrors, placeText, readPlace, type PlaceErrors, type PlaceText } from './placeForm'
import { afterClaimError, afterSetupOpen, afterStagesError } from './setupFlow'
import { addStage, defaultStages, minStages, moveStage, removeStage, renameStage, toItems, toLabels } from './stageList'

/** Where the person is in setup. `closed` means someone else is the first parent. */
export type SetupStep = 'loading' | 'error' | 'closed' | 'signin' | 'page' | 'stages' | 'parents' | 'done'

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

/** The setup steps: check that setup is open, claim it, save the page and stages, add parents, and finish. */
export function useSetup() {
  const [step, setStep] = useState<SetupStep>('loading')
  const [error, setError] = useState<string | null>(null)
  const [you, setYou] = useState('')
  // True when the claim failed, so "Try again" claims again. Otherwise it checks setup_open again.
  const [claimFailed, setClaimFailed] = useState(false)
  // The name from the email step, so a claim retry sends it again. Empty on a resume.
  const [claimName, setClaimName] = useState('')
  // Saved values, so "Back" and the done step show them.
  const [settings, setSettings] = useState({ name: '', dueDate: '', place: placeText(null) })
  const [placeErrors, setPlaceErrors] = useState<PlaceErrors>({})
  // A write in a step: its pending flag and the error it shows inline.
  const [pending, setPending] = useState(false)
  const [stepError, setStepError] = useState<string | null>(null)
  const [stages, setStages] = useState(() => toItems(defaultStages))
  const [secret, setSecret] = useState('')
  // The emails added as parents in step 3, in order.
  const [parents, setParents] = useState<string[]>([])

  const fail = useCallback((err: unknown, onClaim: boolean) => {
    setError(errorText(codeOf(err)))
    setClaimFailed(onClaim)
    setStep('error')
  }, [])

  /** After the code step, or on a resume with an empty name: claim the page. */
  const claim = useCallback(
    (name: string) => {
      setClaimName(name)
      setStep('loading')
      claimSetup(name).then(
        (yours) => {
          setYou(yours)
          setStep('page')
        },
        (err: unknown) => {
          if (afterClaimError(codeOf(err)) === 'closed') setStep('closed')
          else fail(err, true)
        },
      )
    },
    [fail],
  )

  const check = useCallback(() => {
    Promise.all([setupOpen(), accessToken()]).then(
      ([open, token]) => {
        const next = afterSetupOpen(open, token !== null)
        if (next === 'resume') claim('')
        else setStep(next)
      },
      (err: unknown) => fail(err, false),
    )
  }, [fail, claim])

  useEffect(check, [check])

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

  /** Step 1: save the page name, the due date and the birth place, then go to the stages. A bad place saves nothing. */
  const savePage = useCallback(
    (name: string, dueDate: string, typed: PlaceText) => {
      let saved = false
      write(
        async () => {
          const { place, errors } = await readPlace(typed)
          setPlaceErrors(errors)
          if (Object.keys(errors).length > 0) return
          await saveSettings(name, dueDate, place)
          saved = true
        },
        () => {
          if (!saved) return
          setSettings({ name, dueDate, place: typed })
          setStep('stages')
        },
      )
    },
    [write],
  )

  /** Step 1: a changed coordinate loses its error. */
  const placeChanged = useCallback((before: PlaceText, after: PlaceText) => setPlaceErrors((old) => keepPlaceErrors(old, before, after)), [])

  /** Step 2: save the stages, then go to the parents. */
  const saveStageList = useCallback(() => {
    write(
      () =>
        saveStages(toLabels(stages)).catch((err: unknown) => {
          if (afterStagesError(codeOf(err)) === 'error') throw err
        }),
      () => setStep('parents'),
    )
  }, [write, stages])

  /** Step 3: keep each added parent's email for the list and the done step. */
  const addedParent = useCallback((email: string) => setParents((list) => [...list, email]), [])

  /** Step 3: finish setup and keep the first shared link secret. */
  const finish = useCallback(() => {
    write(
      async () => setSecret(await finishSetup()),
      () => setStep('done'),
    )
  }, [write])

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
    if (claimFailed) {
      claim(claimName)
      return
    }
    setStep('loading')
    check()
  }, [claimFailed, claim, claimName, check])

  return {
    step,
    loading: step === 'loading',
    error,
    you,
    settings,
    placeErrors,
    stages,
    labels: toLabels(stages),
    secret,
    parents,
    canRemove: stages.length > minStages,
    pending,
    stepError,
    claim,
    savePage,
    placeChanged,
    saveStageList,
    addedParent,
    finish,
    back,
    edit,
    retry,
  }
}
