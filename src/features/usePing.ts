import { useCallback, useEffect, useState } from 'react'
import { ping } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'

type PingState = { data: string | null; loading: boolean; error: string | null }

const loadingState: PingState = { data: null, loading: true, error: null }

/** Calls ping() once on open. The placeholder home route uses it. */
export function usePing() {
  const [state, setState] = useState<PingState>(loadingState)

  const run = useCallback(() => {
    ping().then(
      (data) => setState({ data, loading: false, error: null }),
      (err: unknown) =>
        setState({ data: null, loading: false, error: errorText(err instanceof AppError ? err.code : 'unknown') }),
    )
  }, [])

  useEffect(run, [run])

  const retry = useCallback(() => {
    setState(loadingState)
    run()
  }, [run])

  return { ...state, retry }
}
