/** The text of one alert. The sender puts it in the push as JSON. */
export type PushMessage = {
  title: string
  body: string
  /** A new alert replaces the old alert with the same tag. */
  tag: string
}

/** Shows when a push has no text we can read. A push must always show an alert, or the browser can block later ones. */
const fallback: PushMessage = { title: 'Baby status', body: 'There is an update. Tap to see it.', tag: 'status' }

/** Reads the `{ title, body, tag }` JSON of a push. The sender leaves `tag` out for an alert about the status. */
export function pushMessage(text: string | undefined): PushMessage {
  if (text === undefined) return fallback
  try {
    const data: unknown = JSON.parse(text)
    if (typeof data !== 'object' || data === null) return fallback
    if (!('title' in data) || typeof data.title !== 'string' || data.title === '') return fallback
    const body = 'body' in data && typeof data.body === 'string' ? data.body : ''
    const tag = 'tag' in data && typeof data.tag === 'string' && data.tag !== '' ? data.tag : 'status'
    return { title: data.title, body, tag }
  } catch {
    return fallback
  }
}
