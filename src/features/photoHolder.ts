type Holder = {
  /** Shows the photo at this path. The same path again does nothing. Null closes the photo. */
  open: (path: string | null) => void
  /** Loads the photo again, only if the last load failed. */
  retry: () => void
}

/**
 * Holds the one photo on screen. It downloads a path once, however often a refresh gives the same
 * path again, because the free plan has 5 GB of downloads a month (F24). It frees the old photo
 * when the path changes. `show` gets '' while the photo loads, its address, or null for no photo
 * and for a failed load.
 */
export function photoHolder(
  load: (path: string) => Promise<string>,
  free: (url: string) => void,
  show: (url: string | null) => void,
): Holder {
  let current: { path: string; url: string | null; failed: boolean } | null = null

  const start = (path: string) => {
    const mine = { path, url: null as string | null, failed: false }
    current = mine
    show('')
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

  return {
    open(path) {
      if (path === (current?.path ?? null)) return
      const url = current?.url ?? null
      current = null
      if (path === null) show(null)
      else start(path)
      if (url !== null) free(url)
    },
    retry() {
      if (current?.failed === true) start(current.path)
    },
  }
}
