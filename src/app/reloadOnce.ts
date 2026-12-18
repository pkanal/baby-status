/** The session storage key that marks "this tab already reloaded for a missing file". */
export const reloadKey = 'reloaded-for-missing-file'

type FlagStore = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/**
 * After a deploy, an old page asks for screen files that are gone. One reload gets the new files.
 * Returns true when it reloads, and false when this tab already reloaded once, so a page never loops.
 */
export function reloadOnce(store: FlagStore, reload: () => void): boolean {
  if (store.getItem(reloadKey) !== null) return false
  store.setItem(reloadKey, '1')
  reload()
  return true
}

/** Call after a screen loads, so the next deploy can reload once again. */
export function clearReloadFlag(store: FlagStore): void {
  store.removeItem(reloadKey)
}
