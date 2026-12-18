import type { Joined } from '@/data/api'

/** The join errors that end the flow on a screen of their own. */
export type JoinStop = 'removed' | 'not_on_list' | 'bad_link' | 'not_ready'

/**
 * Where join and sign-in are. `setup` sends a visitor with no session on a new copy to setup.
 * `welcome` greets a guest after their first join. `home` goes to the status.
 */
export type JoinStep = 'loading' | 'error' | 'setup' | 'signin' | 'name' | 'welcome' | 'home' | JoinStop

const stops: readonly JoinStop[] = ['removed', 'not_on_list', 'bad_link', 'not_ready']

/** The step after a failed join: the name step, a screen of its own, or an error. */
export function afterJoinError(code: string): 'name' | 'error' | JoinStop {
  if (code === 'name_needed') return 'name'
  return stops.find((stop) => stop === code) ?? 'error'
}

/** A guest's first join shows the welcome. "Add a parent" adds the parent welcome. Others go home. */
export function afterJoin(joined: Joined): 'welcome' | 'home' {
  return joined.first && joined.role === 'guest' ? 'welcome' : 'home'
}

/**
 * The first step with no session. The sign-in screen on a new copy sends people to setup. The
 * shared link needs no check, because join refuses with not_ready before setup is done.
 */
export function openStep(signedIn: boolean, setupOpen: boolean): 'join' | 'setup' | 'signin' {
  if (signedIn) return 'join'
  return setupOpen ? 'setup' : 'signin'
}
