// What the push sender does, with no Deno and no network, so Vitest can test it. index.ts connects it.

export type Phone = {
  id: number
  endpoint: string
  p256dh: string
  auth: string
  person_id: string
  people: { removed_at: string | null; role: string }
}
export type Move = { id: number; stage_id: number | null; label: string; note: string | null; changed_by: string }
export type Update = { id: number; body: string; person_id: string; hidden_at: string | null; people: { name: string | null } }
export type Join = { name: string | null; removed_at: string | null }
/** One alert and who gets it. `tag` names its place on the phone, and the worker uses `status` when there is none. */
type Alert = { message: { title: string; body: string; tag?: string }; isFor: (phone: Phone) => boolean }

export type Connections = {
  /** Marks the moves whose alert waits, and gives them. Two calls at the same time never get the same move. */
  takeMoves: () => Promise<Move[]>
  /** The same for parent updates. */
  takeUpdates: () => Promise<Update[]>
  /** The same for guests who joined for the first time. */
  takeJoins: () => Promise<Join[]>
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

/** Gives one alert to the parents for all guests who joined. 2 join alerts at once would hide each other on the phone. */
async function takeJoinAlert(to: Connections): Promise<Alert | undefined> {
  const names = (await to.takeJoins()).filter((j) => j.removed_at === null).map((j) => cut(j.name ?? 'A guest', 40))
  if (names.length === 0) return undefined
  const who = names.length > 3 ? `${names.length} guests` : new Intl.ListFormat('en').format(names)
  return { message: { title: `${who} joined`, body: 'They can see your page now.', tag: 'join' }, isFor: (p) => p.people.role === 'parent' }
}

/**
 * Takes the moves and updates that wait, and gives the one alert to send. A phone shows one status alert at a time,
 * so 2 at once would hide each other. A stage move wins over an update, because it is the bigger news.
 */
async function takeStatusAlert(to: Connections): Promise<Alert | undefined> {
  const updates = await to.takeUpdates()
  const move = newest(await to.takeMoves())
  if (move !== undefined) {
    const noNote = move.stage_id === (await to.lastStage()) ? 'Tap to see the news.' : 'The stage moved.'
    return { message: { title: move.label, body: move.note ?? noNote }, isFor: (p) => p.person_id !== move.changed_by }
  }
  const update = newest(updates.filter((u) => u.hidden_at === null))
  return update && {
    message: { title: `Note from ${update.people.name ?? 'a parent'}`, body: cut(update.body, 120) },
    isFor: (p) => p.person_id !== update.person_id,
  }
}

/** Sends the alerts that wait. A removed person gets none, and nobody gets an alert for their own news. */
export async function sendAlerts(to: Connections): Promise<Result> {
  const alerts = [await takeJoinAlert(to), await takeStatusAlert(to)].filter((a) => a !== undefined)
  if (alerts.length === 0) return { sent: 0, failed: 0, deleted: 0 }
  const phones = (await to.phones()).filter((p) => p.people.removed_at === null && isPushService(p.endpoint))
  const pushes = alerts.flatMap(({ message, isFor }) => phones.filter(isFor).map((phone) => ({ phone, text: JSON.stringify(message) })))
  return sendAll(to, pushes)
}

/** Sends many pushes. A push that fails does not stop the others, and it is not sent again. */
async function sendAll({ push, deletePhones }: Connections, pushes: { phone: Phone; text: string }[]): Promise<Result> {
  let sent = 0
  let failed = 0
  const gone = new Set<number>()
  const queue = pushes.values()
  const lane = async () => {
    for (const { phone, text } of queue) {
      // 0 stands for no answer. The error can hold the phone's address, so nothing logs it (H13).
      const status = await push(phone, text).catch(() => 0)
      if (status >= 200 && status < 300) sent += 1
      else if (status === 404 || status === 410) gone.add(phone.id)
      else {
        failed += 1
        console.error(`A push failed with status ${status}`)
      }
    }
  }
  await Promise.all(Array.from({ length: lanes }, lane))
  // The push service does not know these phones any more.
  if (gone.size > 0) await deletePhones([...gone])
  return { sent, failed, deleted: gone.size }
}
