type Holder = {
  /**
   * Shows the photo at this path. Null closes the photo. `checked` is the time of the last 30-second
   * check. The same path at a new check loads again only if the last load failed, up to `maxTries`.
   */
  open: (path: string | null, checked?: number) => void
  /** The phone is online again: loads a failed photo again, and the count of tries starts over. */
  online: () => void
}

/** Loads of one path before the checks stop, so a broken file costs no downloads all day. */
export const maxTries = 3

/**
 * Holds the one photo on screen. It downloads a path once, however often a refresh gives the same
 * path again, because the free plan has 5 GB of downloads a month (F24). It frees the old photo
 * when the path changes. `show` gets '' while the photo loads, its address, or null for no photo
 * and for a failed load. A new try is silent, so the page does not jump.
 */
export function photoHolder(
  load: (path: string) => Promise<string>,
  free: (url: string) => void,
  show: (url: string | null) => void,
): Holder {
  let current: { path: string; url: string | null; failed: boolean } | null = null
  let tries = 0
  let lastCheck: number | undefined

  const start = (path: string) => {
    const mine = { path, url: null as string | null, failed: false }
    current = mine
    tries += 1
    load(path).then(
      (url) => {
        // The path changed or the screen closed while this photo loaded.
        if (current !== mine) return free(url)
        mine.url = url
        return show(url)
      },
      () => {
        mine.failed = true
        if (current === mine) show(null)
      },
    )
  }

  const again = () => {
    if (current?.failed === true && tries < maxTries) start(current.path)
  }

  return {
    open(path, checked) {
      const newCheck = checked !== lastCheck
      lastCheck = checked
      if (path === (current?.path ?? null)) {
        if (newCheck) again()
        return
      }
      const url = current?.url ?? null
      current = null
      tries = 0
      show(path === null ? null : '')
      if (path !== null) start(path)
      if (url !== null) free(url)
    },
    online() {
      tries = 0
      again()
    },
  }
}
