import { track, type RpcFailure, type RpcName } from '@/lib/track'
import type { Database } from './database.types'
import { accessToken } from './auth'
import { isErrorCode, type ErrorCode } from './errors'

type Functions = Database['public']['Functions']
type ArgsOf<N extends RpcName> = Functions[N]['Args']
type ArgList<N extends RpcName> = [ArgsOf<N>] extends [Record<PropertyKey, never>] ? [] : [args: ArgsOf<N>]
type RowOf<N extends RpcName> = Functions[N]['Returns'] extends (infer R)[] ? R : never
/** `text or null` and `number or null` are for a column that is null for no value. The generated types leave that null out. */
type Kind = 'string' | 'text or null' | 'number' | 'number or null' | 'boolean' | 'strings' | 'notes'

/** True when the row is an object, and each field of the row has its kind. */
function hasKinds(row: unknown, kinds: Record<string, Kind>): boolean {
  if (typeof row !== 'object' || row === null) return false
  return Object.entries<Kind>(kinds).every(([field, kind]) => {
    const value: unknown = Reflect.get(row, field)
    if (kind === 'strings') return Array.isArray(value) && value.every((v) => typeof v === 'string')
    if (kind === 'notes') return isNotes(value)
    if (kind === 'text or null') return value === null || typeof value === 'string'
    if (kind === 'number or null') return value === null || typeof value === 'number'
    return typeof value === kind
  })
}

/** True when the body is a list of exactly one row, and each field of the row has its kind. */
function oneRow<R>(body: unknown, kinds: { [K in keyof R]-?: Kind }): body is R[] {
  return Array.isArray(body) && body.length === 1 && hasKinds(body[0], kinds)
}

/** True when the body is a list of rows, maybe empty, and each field of each row has its kind. */
function allRows<R>(body: unknown, kinds: { [K in keyof R]-?: Kind }): body is R[] {
  return Array.isArray(body) && body.every((row: unknown) => hasKinds(row, kinds))
}

/** One note in the `notes` list of get_status. SQL returns it as jsonb, so the generated type is only Json. */
type NoteRow = { id: number; by: string; body: string; created_at: string; kind: string }

export function isNotes(value: unknown): value is NoteRow[] {
  return allRows<NoteRow>(value, { id: 'number', by: 'string', body: 'string', created_at: 'string', kind: 'string' })
}

/** The path of an old photo, or null for none. The generated type of the reply leaves the null out. */
const isOldPath = (body: unknown): body is string => body === null || typeof body === 'string'

/**
 * One type guard per SQL function: does the reply have the type in database.types.ts?
 * A new function adds its line here, so rpc() never trusts a reply it did not check.
 */
const isReply: { [N in RpcName]: (body: unknown) => body is Functions[N]['Returns'] } = {
  add_person: (body) => body === undefined,
  check_email: (body) => body === 'removed' || body === 'ok',
  check_status: (body) =>
    oneRow<RowOf<'check_status'>>(body, { change_id: 'number', notes_changed_at: 'string', closed: 'boolean' }),
  claim_setup: (body) => typeof body === 'string',
  close_page: (body) => body === undefined,
  finish_setup: (body) => typeof body === 'string',
  get_share_link: (body) => typeof body === 'string',
  get_status: (body) =>
    oneRow<RowOf<'get_status'>>(body, {
      change_id: 'number',
      notes_changed_at: 'string',
      page_name: 'string',
      due_date: 'string',
      stages: 'strings',
      current_index: 'number',
      stage: 'string',
      note: 'string',
      changed_at: 'string',
      changed_by: 'string',
      you: 'string',
      role: 'string',
      // Nothing shows it now. get_status keeps it, because an open page of the old app checks for it.
      arrived_at: 'string',
      closed: 'boolean',
      notes: 'notes',
      note_count: 'number',
      update_by: 'string',
      update_body: 'string',
      update_at: 'string',
      photo_path: 'text or null', photo_alt: 'text or null',
      baby_name: 'text or null', weight_oz: 'number or null', born_on: 'text or null', born_at: 'text or null',
      sun_sign: 'text or null', moon_sign: 'text or null', rising_sign: 'text or null',
      place_name: 'text or null', lat: 'number or null', lng: 'number or null', time_zone: 'text or null',
    }),
  hide_note: (body) => body === undefined,
  join: (body) => oneRow<RowOf<'join'>>(body, { role: 'string', first_join: 'boolean', you: 'string', page_name: 'string' }),
  list_people: (body) =>
    allRows<RowOf<'list_people'>>(body, {
      id: 'string',
      name: 'string',
      email: 'string',
      role: 'string',
      joined_at: 'string',
      added_by: 'string',
      is_you: 'boolean',
    }),
  list_notes: (body) =>
    allRows<RowOf<'list_notes'>>(body, {
      id: 'number',
      by: 'string',
      body: 'string',
      created_at: 'string',
      older: 'number',
      kind: 'string',
      hidden: 'boolean',
      total: 'number',
      hidden_total: 'number',
    }),
  make_new_link: (body) => typeof body === 'string',
  next_stage: (body) => body === undefined,
  photo_role_ok: (body) => typeof body === 'boolean',
  ping: (body) => typeof body === 'string',
  post_note: (body) => body === undefined,
  post_update: (body) => body === undefined,
  previous_stage: (body) => body === undefined,
  remove_person: (body) => body === undefined,
  remove_photo: isOldPath,
  remove_push_subscription: (body) => body === undefined,
  save_details: (body) => body === undefined,
  save_photo: isOldPath,
  save_push_subscription: (body) => body === undefined,
  save_settings: (body) => body === undefined,
  save_stages: (body) => body === undefined,
  setup_open: (body) => typeof body === 'boolean',
  show_note: (body) => body === undefined,
}

/** An error with a code from errors.ts. Screens show errorText(code), never the message. */
export class AppError extends Error {
  readonly code: ErrorCode
  /** The size of the photo, for `photo_too_big`. errorText(code, sizeMb) shows it. */
  readonly sizeMb: number | undefined

  constructor(code: ErrorCode, sizeMb?: number) {
    super(code)
    this.name = 'AppError'
    this.code = code
    this.sizeMb = sizeMb
  }
}

const url = import.meta.env.VITE_SUPABASE_URL ?? ''
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''

/** Reads the short code that a SQL function raised, for example 'setup_closed'. */
export function codeFromReply(body: unknown): ErrorCode | null {
  if (typeof body !== 'object' || body === null || !('message' in body)) return null
  const { message } = body
  return typeof message === 'string' && isErrorCode(message) ? message : null
}

/** Calls one SQL function. This is the one fetch for SQL functions and the one error path. */
export async function rpc<N extends RpcName>(name: N, ...args: ArgList<N>): Promise<Functions[N]['Returns']> {
  const started = performance.now()
  const fail = (failure: RpcFailure): AppError => {
    track('rpc_error', { rpc: name, error_code: failure, duration_ms: Math.round(performance.now() - started) })
    return new AppError(failure === 'network' ? 'network' : 'unknown')
  }

  const token = await accessToken()
  let res: Response
  try {
    res = await fetch(`${url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      // The publishable key is not a JWT, so Authorization carries only a session token.
      headers: {
        apikey: key,
        'Content-Type': 'application/json',
        ...(token === null ? {} : { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify(args[0] ?? {}),
    })
  } catch {
    throw fail('network')
  }

  // A function that returns void replies 204 with no body. Its guard accepts undefined.
  const none: unknown = undefined
  if (res.status === 204) {
    if (isReply[name](none)) return none
    throw fail('bad_reply')
  }
  const body: unknown = await res.json().catch(() => undefined)
  if (!res.ok) {
    const code = codeFromReply(body)
    if (code !== null) throw new AppError(code)
    throw fail(body === undefined ? 'http' : 'unknown_code')
  }
  if (body === undefined || !isReply[name](body)) throw fail('bad_reply')
  return body
}
