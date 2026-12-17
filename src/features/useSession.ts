import { useEffect, useState } from 'react'
import { auth } from '@/data/auth'

type SessionState = { loading: boolean; signedIn: boolean }

/** Signed in or not. It follows each sign-in and each token refresh. */
export function useSession(): SessionState {
  const [state, setState] = useState<SessionState>({ loading: true, signedIn: false })
  useEffect(() => {
    const { data } = auth.onAuthStateChange((_event, session) => setState({ loading: false, signedIn: session !== null }))
    return () => data.subscription.unsubscribe()
  }, [])
  return state
}
