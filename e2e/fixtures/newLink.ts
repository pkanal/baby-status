import { authFixtures } from './auth'
import { asParent, statusFixtures } from './status'

/** A made-up secret that make_new_link returns. */
export const newSecret = 'Hc4pW9FakeNewSecretForScreenshots012345678'

const filled = 'filled' as const

/** The "Make a new link" states of the People route (F31), mockups 61 and 62. `oldSecret` is the loaded link. */
export function newLinkStates(now: Date, oldSecret: string) {
  const { savedSession } = authFixtures(now)
  const { labor } = statusFixtures(now)
  const rpc = { get_status: { body: [asParent(labor)] }, get_share_link: { body: oldSecret }, make_new_link: { body: newSecret } }
  const toConfirm = [{ click: 'Make a new link' }]
  return {
    'new-link-confirm': { rpc, storage: savedSession, steps: toConfirm, shows: filled, ready: 'Make a new shared link?' },
    'new-link-ready': {
      rpc,
      storage: savedSession,
      steps: [...toConfirm, { click: 'Make a new link' }],
      shows: filled,
      ready: 'New link is ready',
    },
  }
}
