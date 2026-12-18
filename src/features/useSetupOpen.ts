import { useCallback, useEffect, useState } from 'react'
import { setupOpen } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'

type SetupOpenState = { data: boolean | null; loading: boolean; error: string | null }

const loadingState: SetupOpenState = { data: null, loading: true, error: null }

/** Calls setup_open() once on open. While it is true, the screen sends people to setup. */
export function useSetupOpen() {
  const [state, setState] = useState<SetupOpenState>(loadingState)

  const run = useCallback(() => {
    setupOpen().then(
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
