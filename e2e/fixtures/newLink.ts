/** A made-up secret that make_new_link returns. */
export const newSecret = 'Hc4pW9FakeNewSecretForScreenshots012345678'

const filled = 'filled' as const

/**
 * The "Make a new link" states of the People route (F31), mockups 61 and 62. `rpc` holds the
 * People replies, and `storage` the saved session.
 */
export function newLinkStates(rpc: Record<string, unknown>, storage: Record<string, string>) {
  const withLink = { ...rpc, make_new_link: { body: newSecret } }
  const toConfirm = [{ click: 'Make a new link' }]
  return {
    'new-link-confirm': { rpc: withLink, storage, steps: toConfirm, shows: filled, ready: 'Make a new shared link?' },
    'new-link-ready': {
      rpc: withLink,
      storage,
      steps: [...toConfirm, { click: 'Make a new link' }],
      shows: filled,
      ready: 'New link is ready',
    },
  }
}
