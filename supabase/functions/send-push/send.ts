// What the push sender does, with no Deno and no network, so Vitest can test it. index.ts connects it.

export type Phone = {
  id: number
  endpoint: string
  p256dh: string
  auth: string
  person_id: string
  people: { removed_at: string | null }
}
export type Move = { id: number; stage_id: number | null; label: string; note: string | null; changed_by: string }
export type Update = { id: number; body: string; person_id: string; hidden_at: string | null; people: { name: string | null } }
type Alert = { title: string; body: string; by: string }

export type Connections = {
  /** Marks the moves whose alert waits, and gives them. Two calls at the same time never get the same move. */
  takeMoves: () => Promise<Move[]>
  /** The same for parent updates. */
  takeUpdates: () => Promise<Update[]>
  lastStage: () => Promise<number | undefined>
  phones: () => Promise<Phone[]>
  deletePhones: (ids: number[]) => Promise<void>
  /** Sends one push and gives the HTTP status of the push service. */
  push: (phone: Phone, text: string) => Promise<number>
}
export type Result = { sent: number; failed: number; deleted: number }

/** How many pushes go out at the same time. */
const lanes = 20

// The push services of Chrome, Safari, Firefox and Edge. A phone's address comes from the browser, so without
// this list a guest could make the server call any host.
const hosts = ['fcm.googleapis.com', 'jmt17.google.com']
const domains = ['.push.apple.com', '.push.services.mozilla.com', '.notify.windows.com']

/** True for an https address at a known push service. */
export function isPushService(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false
  const { protocol, hostname, port } = new URL(endpoint)
  return protocol === 'https:' && port === '' && (hosts.includes(hostname) || domains.some((d) => hostname.endsWith(d)))
}

/** Cuts a text to `max` characters, with "…" as the last one. A character here is what a person sees, so an emoji never breaks. */
export function cut(text: string, max: number): string {
  const characters = Array.from(new Intl.Segmenter().segment(text), (s) => s.segment)
  return characters.length <= max ? text : `${characters.slice(0, max - 1).join('').trimEnd()}…`
}

const newest = <T extends { id: number }>(rows: T[]): T | undefined => rows.toSorted((a, b) => b.id - a.id)[0]

/**
 * Takes everything that waits, and gives the one alert to send. A phone shows one status alert at a time, so 2
 * alerts at once would hide each other. A stage move wins over an update, because it is the bigger news.
 */
async function takeAlert(to: Connections): Promise<Alert | undefined> {
  const updates = await to.takeUpdates()
  const move = newest(await to.takeMoves())
  if (move !== undefined) {
    const noNote = move.stage_id === (await to.lastStage()) ? 'Tap to see the news.' : 'The stage moved.'
    return { title: move.label, body: move.note ?? noNote, by: move.changed_by }
  }
  const update = newest(updates.filter((u) => u.hidden_at === null))
  return update && { title: `Note from ${update.people.name ?? 'a parent'}`, body: cut(update.body, 120), by: update.person_id }
}

/** Sends the alert that waits, if there is one, to every member's phones except those of the person who made the news. */
export async function sendAlert(to: Connections): Promise<Result> {
  const alert = await takeAlert(to)
  if (alert === undefined) return { sent: 0, failed: 0, deleted: 0 }
  const { title, body, by } = alert
  const text = JSON.stringify({ title, body })
  const phones = (await to.phones()).filter((p) => p.person_id !== by && p.people.removed_at === null && isPushService(p.endpoint))
  return sendToAll(to, phones, text)
}

/** Sends one text to many phones. A push that fails does not stop the others, and it is not sent again. */
async function sendToAll({ push, deletePhones }: Connections, phones: Phone[], text: string): Promise<Result> {
  let sent = 0
  const gone: number[] = []
  const queue = phones.values()
  const lane = async () => {
    for (const phone of queue) {
      // 0 stands for no answer. The error can hold the phone's address, so nothing logs it (H13).
      const status = await push(phone, text).catch(() => 0)
      if (status >= 200 && status < 300) sent += 1
      else if (status === 404 || status === 410) gone.push(phone.id)
      else console.error(`A push failed with status ${status}`)
    }
  }
  await Promise.all(Array.from({ length: lanes }, lane))
  // The push service does not know these phones any more.
  if (gone.length > 0) await deletePhones(gone)
  return { sent, failed: phones.length - sent - gone.length, deleted: gone.length }
}
