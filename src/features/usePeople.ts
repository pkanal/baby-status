import { useCallback, useEffect, useState } from 'react'
import { getShareLink, getStatus } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { canMoveStage } from './moveStage'

type PeopleData = { pageName: string; you: string; secret: string }

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

/**
 * The top of People: the page name and the caller's name for the admin menu, and the shared link.
 * A person who does not get the admin menu goes home (`home`).
 */
export function usePeople() {
  const [data, setData] = useState<PeopleData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [home, setHome] = useState(false)

  const load = useCallback(() => {
    getStatus()
      .then(async (status) => {
        if (!canMoveStage(status.role)) return setHome(true)
        return setData({ pageName: status.pageName, you: status.you, secret: await getShareLink() })
      })
      .catch((err: unknown) => setError(errorText(codeOf(err))))
  }, [])

  useEffect(load, [load])

  const retry = useCallback(() => {
    setError(null)
    load()
  }, [load])

  return { data, loading: data === null && error === null, error, home, retry }
}
