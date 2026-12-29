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

export type Connections = {
  /** Marks the moves whose alert waits, and gives them. Two calls at the same time never get the same move. */
  takeMoves: () => Promise<Move[]>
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

/** Sends the alert for the newest stage move that waits, to every member's phones except the mover's. */
export async function sendStageAlert(to: Connections): Promise<Result> {
  const moves = await to.takeMoves()
  // More than one move waits only after a failed call. Then the older ones are old news.
  const move = moves.toSorted((a, b) => b.id - a.id)[0]
  if (move === undefined) return { sent: 0, failed: 0, deleted: 0 }

  const noNote = move.stage_id === (await to.lastStage()) ? 'Tap to see the news.' : 'The stage moved.'
  const text = JSON.stringify({ title: move.label, body: move.note ?? noNote })

  const phones = (await to.phones()).filter((p) => p.person_id !== move.changed_by && p.people.removed_at === null && isPushService(p.endpoint))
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
