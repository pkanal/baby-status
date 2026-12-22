import { useCallback, useEffect, useState } from 'react'
import { getShareLink, getStatus, listPeople, removePerson, type Person } from '@/data/api'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { canMoveStage } from './moveStage'
import { useNewLink } from './useNewLink'

/** `loadedAt` is when the list came, in ms, for the join lines. */
type PeopleData = { pageName: string; you: string; secret: string; people: Person[]; loadedAt: number }

function codeOf(err: unknown): string {
  return err instanceof AppError ? err.code : 'unknown'
}

/**
 * People: the page name and the caller's name for the admin menu, the shared link and the list.
 * A person who does not get the admin menu goes home (`home`). `newLink` runs "Make a new link".
 */
export function usePeople() {
  const [data, setData] = useState<PeopleData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [home, setHome] = useState(false)
  const newLink = useNewLink()

  const load = useCallback(() => {
    getStatus()
      .then(async (status) => {
        if (!canMoveStage(status.role)) return setHome(true)
        const [secret, people] = await Promise.all([getShareLink(), listPeople()])
        return setData({ pageName: status.pageName, you: status.you, secret, people, loadedAt: Date.now() })
      })
      .catch((err: unknown) => setError(errorText(codeOf(err))))
  }, [])

  useEffect(load, [load])

  const retry = useCallback(() => {
    setError(null)
    load()
  }, [load])

  /** Loads the list again, for example after "Add a parent". Rejects on a failure. */
  const reloadList = useCallback(async () => {
    const people = await listPeople()
    setData((old) => (old === null ? old : { ...old, people, loadedAt: Date.now() }))
  }, [])

  /** Removes a person, and takes their card off the list. Resolves to an error text, or null when it worked. */
  const remove = useCallback(async (person: Person): Promise<string | null> => {
    try {
      await removePerson(person.id)
    } catch (err: unknown) {
      return errorText(codeOf(err))
    }
    setData((old) => (old === null ? old : { ...old, people: old.people.filter((p) => p.id !== person.id) }))
    return null
  }, [])

  return { data, loading: data === null && error === null, error, home, retry, reloadList, remove, newLink }
}
