import { useCallback, useEffect, useRef, useState } from 'react'
import { checkEmail, checkStatus, closePage, getStatus, moveStage, setupOpen, type Status } from '@/data/api'
import { accessToken, endSession, sessionEmail } from '@/data/auth'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { arrivedLine } from './arrivedAt'
import { moveTarget, type Move } from './moveStage'
import { newestNote } from './newestNote'
import { afterNoAccess, errorView, needsFull, newsText, refreshMs } from './refresh'
import { clearSaved, loadSaved, saveStatus } from './savedStatus'
import { ago, timeAgo } from './timeAgo'

/** The stage after a move. `id` goes up by 1, so each move gives one toast. */
export type StageUpdate = { stage: string; id: number }

type StatusState = {
  data: Status | null
  error: string | null
  removed: boolean
  /** True when a visitor reaches a new copy before setup, so the screen sends them there. */
  toSetup: boolean
  /** True when a visitor with no session reaches a set-up page, so the screen sends them to sign in. */
  signedOut: boolean
  /** News that a refresh found, for the "New update!" toast. Each one is a new object. */
  update: { text: string } | null
  /** The stage after this person's own move, for the "Stage moved" toast. */
  moved: StageUpdate | null
}

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

const visible = () => document.visibilityState === 'visible'

/**
 * The refresh rule (F24). On open it shows the saved status at once, then calls check_status().
 * It calls get_status() when nothing is saved or a check shows a change. While the tab is
 * visible, it calls check_status() every 30 seconds. While the tab is hidden, it calls nothing.
 */
export function useStatus() {
  const [state, setState] = useState<StatusState>(() => ({
    data: loadSaved(localStorage),
    error: null,
    removed: false,
    toSetup: false,
    signedOut: false,
    update: null,
    moved: null,
  }))
  // The note for the next move, a move in progress, and the error of the last one.
  const [note, setNote] = useState('')
  const [moving, setMoving] = useState(false)
  const [moveError, setMoveError] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  // The status on screen, read by the timer without restarting it.
  const shown = useRef<Status | null>(state.data)
  // True while a refresh runs, so a slow reply and the next tick never overlap.
  const busy = useRef(false)
  // True after the first refresh. Before it, a change can be older than this visit.
  const live = useRef(false)

  const fail = useCallback((err: unknown) => {
    const code = codeOf(err)
    if (errorView(code, shown.current !== null) !== 'removed') {
      setState((s) => ({ ...s, error: errorText(code) }))
      return
    }
    // F26: a person with no access keeps no saved status.
    clearSaved(localStorage)
    shown.current = null
    const end = (next: ReturnType<typeof afterNoAccess>) =>
      setState((s) => ({ ...s, data: null, error: null, removed: next === 'removed', toSetup: next === 'setup', signedOut: next === 'signin' }))
    const decide = async () => {
      const [open, token, email] = await Promise.all([setupOpen(), accessToken(), sessionEmail()])
      const removed = token !== null && email !== '' && (await checkEmail(email)) === 'removed'
      const next = afterNoAccess(open, removed)
      // A session with no row on the list ends, so sign-in starts at the email step.
      if (next === 'signin' && token !== null) await endSession()
      return next
    }
    // When the checks fail, sign-in is safer than telling a person they were removed.
    decide().then(end, () => end('signin'))
  }, [])

  // `own` is true after this person's move or update, so it gives no "New update!" toast.
  const load = useCallback(async (own = false) => {
    const status = await getStatus()
    const text = own ? null : newsText(shown.current, status, live.current)
    shown.current = status
    saveStatus(localStorage, status)
    setState((s) => ({
      ...s,
      data: status,
      error: null,
      update: text === null ? s.update : { text },
    }))
  }, [])

  /** Calls get_status() once, after a write (F25). */
  const reload = useCallback((own = false) => load(own).catch(fail), [load, fail])

  const refresh = useCallback(() => {
    if (busy.current) return
    busy.current = true
    setNow(Date.now())
    const saved = shown.current
    // With no session, the server would refuse every call, so the page asks for none.
    const run = accessToken().then((token) => {
      if (token === null) throw new AppError('no_access')
      if (saved === null) return load()
      return checkStatus().then((check) =>
        needsFull(saved, check) ? load() : setState((s) => (s.error === null ? s : { ...s, error: null })),
      )
    })
    run.then(() => void (live.current = true), fail).finally(() => {
      busy.current = false
    })
  }, [load, fail])

  const stopped = state.removed || state.toSetup || state.signedOut

  useEffect(() => {
    // After no_access or the move to setup, nothing calls the server again.
    if (stopped) return undefined
    let timer: number | undefined
    const stop = () => window.clearInterval(timer)
    const start = () => {
      refresh()
      timer = window.setInterval(refresh, refreshMs)
    }
    const onChange = () => {
      stop()
      if (visible()) start()
    }
    if (visible()) start()
    document.addEventListener('visibilitychange', onChange)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onChange)
    }
  }, [refresh, stopped])

  const retry = useCallback(() => {
    setState((s) => ({ ...s, error: null }))
    refresh()
  }, [refresh])

  /** Moves the stage with the note, then calls get_status() once (F25), after a refused move too. */
  const move = useCallback(
    (which: Move) => {
      const from = shown.current
      const stage = from === null ? undefined : moveTarget(from.stages, from.current, which)
      setMoving(true)
      setMoveError(null)
      moveStage(which, note)
        .then(
          () => {
            setNote('')
            return reload(true).then(() => setState((s) => ({ ...s, moved: { stage: stage ?? '', id: (s.moved?.id ?? 0) + 1 } })))
          },
          (err: unknown) => {
            setMoveError(errorText(codeOf(err)))
            return reload(true)
          },
        )
        .finally(() => setMoving(false))
    },
    [reload, note],
  )

  /** Closes the page, then calls get_status() once (F25). It shares the move's pending and error. */
  const close = useCallback(() => {
    setMoving(true)
    setMoveError(null)
    closePage()
      .catch((err: unknown) => setMoveError(errorText(codeOf(err))))
      .finally(() => reload(true).then(() => setMoving(false)))
  }, [reload])

  const { data } = state
  return {
    ...state,
    loading: data === null && state.error === null && !state.removed,
    newest: data === null ? null : newestNote(data),
    updated: data === null ? '' : timeAgo(data.changedAt, now),
    ago: data === null ? '' : ago(data.changedAt, now),
    arrived: data === null ? '' : arrivedLine(data.pageName, data.arrivedAt),
    now,
    reload,
    retry,
    note,
    setNote,
    move,
    moving,
    moveError,
    close,
  }
}
