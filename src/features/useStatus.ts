import { useCallback, useEffect, useRef, useState } from 'react'
import { checkStatus, getStatus, setupOpen, type Status } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { errorView, needsFull, newStage, refreshMs } from './refresh'
import { clearSaved, loadSaved, saveStatus } from './savedStatus'
import { timeAgo } from './timeAgo'

/** A new stage that a refresh found. `id` is its change id, so each move gives one toast. */
export type StageUpdate = { stage: string; id: number }

type StatusState = {
  data: Status | null
  error: string | null
  removed: boolean
  /** True when a visitor reaches a new copy before setup, so the screen sends them there. */
  toSetup: boolean
  update: StageUpdate | null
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
    update: null,
  }))
  const [now, setNow] = useState(() => Date.now())
  // The status on screen, read by the timer without restarting it.
  const shown = useRef<Status | null>(state.data)
  // True while a refresh runs, so a slow reply and the next tick never overlap.
  const busy = useRef(false)

  const fail = useCallback((err: unknown) => {
    const code = codeOf(err)
    if (errorView(code, shown.current !== null) !== 'removed') {
      setState((s) => ({ ...s, error: errorText(code) }))
      return
    }
    // F26: a person with no access keeps no saved status.
    clearSaved(localStorage)
    shown.current = null
    // A visitor with no session on a new copy has no access too. Setup is where they go.
    const end = (toSetup: boolean) => setState((s) => ({ ...s, data: null, error: null, removed: !toSetup, toSetup }))
    setupOpen().then(end, () => end(false))
  }, [])

  const load = useCallback(async () => {
    const status = await getStatus()
    const stage = newStage(shown.current, status)
    shown.current = status
    saveStatus(localStorage, status)
    setState((s) => ({
      ...s,
      data: status,
      error: null,
      update: stage === null ? s.update : { stage, id: status.changeId },
    }))
  }, [])

  const refresh = useCallback(() => {
    if (busy.current) return
    busy.current = true
    setNow(Date.now())
    const saved = shown.current
    const run =
      saved === null
        ? load()
        : checkStatus().then((check) =>
            needsFull(saved, check) ? load() : setState((s) => (s.error === null ? s : { ...s, error: null })),
          )
    run.catch(fail).finally(() => {
      busy.current = false
    })
  }, [load, fail])

  const stopped = state.removed || state.toSetup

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

  const { data, error, removed, toSetup, update } = state
  return {
    data,
    loading: data === null && error === null && !removed,
    error,
    removed,
    toSetup,
    update,
    updated: data === null ? '' : timeAgo(data.changedAt, now),
    retry,
  }
}
