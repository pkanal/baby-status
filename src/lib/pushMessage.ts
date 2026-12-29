/** The text of one alert. The sender puts it in the push as JSON. */
export type PushMessage = { title: string; body: string }

/** Shows when a push has no text we can read. A push must always show an alert, or the browser can block later ones. */
const fallback: PushMessage = { title: 'Baby status', body: 'There is an update. Tap to see it.' }

/** Reads the `{ title, body }` JSON of a push. */
export function pushMessage(text: string | undefined): PushMessage {
  if (text === undefined) return fallback
  try {
    const data: unknown = JSON.parse(text)
    if (typeof data !== 'object' || data === null) return fallback
    if (!('title' in data) || typeof data.title !== 'string' || data.title === '') return fallback
    return { title: data.title, body: 'body' in data && typeof data.body === 'string' ? data.body : '' }
  } catch {
    return fallback
  }
}
