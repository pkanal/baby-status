// The push sender, a Supabase Edge Function (docs/architecture.md, "Push"). Triggers on 3 tables call it.
// Anyone can call it, because config.jsonc turns the sign-in check off. So it never reads what a caller sends, and
// its answer says nothing about people or phones. A call with no waiting alert does nothing.
import { generateRequestDetails } from 'npm:web-push@4.0.0'
import { sendAlerts, type Connections } from './send.ts'

declare const EdgeRuntime: { waitUntil: (work: Promise<unknown>) => void }

const env = (name: string) => Deno.env.get(name) ?? ''
const names = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT']
const timeoutMs = 10_000

/** Supabase sets the secret keys by name. A project with only the old keys has the service_role key, a JWT. */
function databaseHeaders(): Record<string, string> {
  const keys: Record<string, string> = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}')
  const key = keys['default'] ?? Object.values(keys)[0]
  if (key !== undefined) return { apikey: key }
  const old = env('SUPABASE_SERVICE_ROLE_KEY')
  return { apikey: old, Authorization: `Bearer ${old}` }
}

/** Calls the REST API of the database and gives the answer. */
async function rest(method: 'GET' | 'PATCH' | 'DELETE', path: string, body?: object) {
  const response = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, {
    method,
    headers: { ...databaseHeaders(), 'Content-Type': 'application/json', Prefer: method === 'PATCH' ? 'return=representation' : '' },
    body: body && JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  })
  // The table name only, because the rest of the path and the answer can hold personal data.
  if (!response.ok) throw new Error(`${method} ${path.split('?')[0]} gave status ${response.status}`)
  return method === 'DELETE' ? undefined : response.json()
}

// One update marks the rows and returns them, so the database gives each row to one call only.
const take = (table: string, columns: string, mark = 'pushed_at') =>
  rest('PATCH', `${table}?${mark}=is.null&select=${columns}`, { [mark]: new Date().toISOString() })

const takeMoves: Connections['takeMoves'] = () => take('status_changes', 'id,stage_id,label,note,changed_by')

// Names the link to the writer, because hidden_by links notes to people too.
const takeUpdates: Connections['takeUpdates'] = () =>
  take('notes', 'id,body,person_id,hidden_at,people!notes_person_id_fkey(name)')

const takeJoins: Connections['takeJoins'] = () => take('people', 'name,removed_at', 'join_pushed_at')

const lastStage: Connections['lastStage'] = async () =>
  (await rest('GET', 'stages?select=id&order=position.desc&limit=1'))[0]?.id

const phones: Connections['phones'] = () =>
  rest('GET', 'push_subscriptions?select=id,endpoint,p256dh,auth,person_id,people(removed_at,role)')

const deletePhones: Connections['deletePhones'] = (ids) => rest('DELETE', `push_subscriptions?id=in.(${ids.join(',')})`)

const push: Connections['push'] = async ({ endpoint, p256dh, auth }, text) => {
  const request = generateRequestDetails({ endpoint, keys: { p256dh, auth } }, text, {
    vapidDetails: { subject: env('VAPID_SUBJECT'), publicKey: env('VAPID_PUBLIC_KEY'), privateKey: env('VAPID_PRIVATE_KEY') },
    // A phone that is off gets the alert within a day. High urgency wakes a phone that sleeps.
    TTL: 24 * 60 * 60,
    urgency: 'high',
  })
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: request.headers,
    body: request.body,
    // The address is checked, but the target of a redirect is not. So a redirect counts as a failure.
    redirect: 'manual',
    signal: AbortSignal.timeout(timeoutMs),
  })
  await response.body?.cancel()
  return response.status
}

async function run(): Promise<void> {
  try {
    const { sent, failed, deleted } = await sendAlerts({ takeMoves, takeUpdates, takeJoins, lastStage, phones, deletePhones, push })
    console.log(`Pushes: ${sent} sent, ${failed} failed, ${deleted} deleted`)
  } catch (error) {
    console.error('Alert not sent:', error instanceof Error ? error.message : 'unknown error')
  }
}

Deno.serve(() => {
  const missing = names.filter((name) => env(name) === '')
  if (missing.length > 0) {
    // Names only. A secret never goes into a log line.
    console.error(`Missing secrets: ${missing.join(', ')}`)
    return new Response('not set up', { status: 500 })
  }
  // Answers first, because the database does not wait for the pushes.
  EdgeRuntime.waitUntil(run())
  return new Response('ok')
})
