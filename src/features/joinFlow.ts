import type { Joined } from '@/data/api'
import { canMoveStage } from './moveStage'

/** The join errors that end the flow on a screen of their own. */
export type JoinStop = 'removed' | 'not_on_list' | 'bad_link' | 'not_ready' | 'closed'

/**
 * Where join and sign-in are. `setup` sends a visitor with no session on a new copy to setup.
 * `welcome` greets a guest after their first join, and `welcome-parent` an added parent.
 * `home` goes to the status.
 */
export type JoinStep = 'loading' | 'error' | 'setup' | 'signin' | 'name' | 'welcome' | 'welcome-parent' | 'home' | JoinStop

const stops: readonly JoinStop[] = ['removed', 'not_on_list', 'bad_link', 'not_ready', 'closed']

/** The step after a failed join: the name step, a screen of its own, or an error. */
export function afterJoinError(code: string): 'name' | 'error' | JoinStop {
  if (code === 'name_needed') return 'name'
  return stops.find((stop) => stop === code) ?? 'error'
}

/**
 * A first join shows a welcome: the parent welcome for a role with the parent screens, the guest
 * welcome for a guest. Anyone else, and every later join, goes home.
 */
export function afterJoin(joined: Joined): 'welcome' | 'welcome-parent' | 'home' {
  if (!joined.first) return 'home'
  if (canMoveStage(joined.role)) return 'welcome-parent'
  return joined.role === 'guest' ? 'welcome' : 'home'
}

/**
 * The first step with no session. The sign-in screen on a new copy sends people to setup. The
 * shared link needs no check, because join refuses with not_ready before setup is done.
 */
export function openStep(signedIn: boolean, setupOpen: boolean): 'join' | 'setup' | 'signin' {
  if (signedIn) return 'join'
  return setupOpen ? 'setup' : 'signin'
}
