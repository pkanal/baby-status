import type { Database } from '@/data/database.types'

/** Names of the SQL functions that the page calls. */
export type RpcName = keyof Database['public']['Functions']

/** Kinds of failure that rpc() reports. Never the raw error text. */
export type RpcFailure = 'network' | 'http' | 'bad_reply' | 'unknown_code'

export type RouteName = '/' | '/join' | '/signin' | '/setup' | '/people' | '/install' | '/notes' | '/details' | '/unknown'

/**
 * The 4 web events and their fields. Each field is a number, a boolean or a
 * fixed set of strings, never a plain string (H13).
 */
export type WebEvents = {
  page_load: { route: RouteName }
  signin_code_requested: Record<string, never>
  signin_failed: { reason: 'wrong_code' | 'expired' | 'rate_limited' }
  rpc_error: { rpc: RpcName; error_code: RpcFailure; duration_ms: number }
}

export type WebEventName = keyof WebEvents

const key = import.meta.env.VITE_HONEYCOMB_WEB_KEY ?? ''
const endpoint = 'https://api.honeycomb.io/1/events/web'

/** Sends one telemetry event. Returns at once while no key is set. */
export function track<E extends WebEventName>(event: E, fields: WebEvents[E]): void {
  if (key === '') return
  const body = JSON.stringify({ name: event, app_version: __APP_VERSION__, ...fields })
  void fetch(endpoint, {
    method: 'POST',
    keepalive: true,
    headers: { 'Content-Type': 'application/json', 'X-Honeycomb-Team': key },
    body,
  }).catch(() => undefined)
}
