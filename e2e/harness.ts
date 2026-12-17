import type { Page } from '@playwright/test'

/** The fake Supabase URL of the e2e build. No request ever leaves the browser. */
export const supabaseUrl = 'https://supabase.test'

/** The fixed clock of every screenshot. */
export const fixedTime = new Date('2026-12-01T10:00:00Z')

/** One fake reply. 'hang' never answers, for the loading state. 'offline' fails like a lost network. */
export type Reply = { status?: number; body: unknown } | 'hang' | 'offline'

export type ScreenState = {
  /** One fake reply per SQL function that the screen calls. A call with no reply fails the test. */
  rpc: Record<string, Reply>
  /** Local storage before the page opens, for example a saved session. */
  storage?: Record<string, string>
  /** The accessible name of a button that opens a dialog (F37). */
  dialog?: string
}

export type StateName = 'loading' | 'error' | 'empty' | 'filled'

/** The states of one route in e2e/states.ts (F31). */
export type RouteStates = {
  /** The hash to open, for example '#/' or '#/join/test-secret'. */
  hash: string
  /** True when the route shows a list. Then it has an empty state too. */
  list: boolean
  states: {
    loading: ScreenState
    error: ScreenState
    /** `ready` is text that shows once the filled state is on screen. */
    filled: ScreenState & { ready: string }
    empty?: ScreenState
  }
}

export type States = Record<string, RouteStates>

export type Opened = { requests: string[]; unexpected: string[] }

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, GET, OPTIONS' }

/** Opens one state: fixed clock, fake Supabase, then the page. It records every request (F47). */
export async function openState(page: Page, hash: string, state: ScreenState): Promise<Opened> {
  const opened: Opened = { requests: [], unexpected: [] }
  page.on('request', (r) => opened.requests.push(r.url()))
  await page.clock.setFixedTime(fixedTime)
  if (state.storage !== undefined) {
    await page.addInitScript((items) => {
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v)
    }, state.storage)
  }
  await page.route(`${supabaseUrl}/**`, async (route) => {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const name = /\/rest\/v1\/rpc\/([a-z_]+)$/.exec(new URL(req.url()).pathname)?.[1] ?? ''
    const reply = state.rpc[name]
    if (reply === undefined) {
      opened.unexpected.push(req.url())
      return route.fulfill({ status: 500, headers: cors, json: { message: 'no_fixture' } })
    }
    if (reply === 'hang') return
    if (reply === 'offline') return route.abort('internetdisconnected')
    return route.fulfill({ status: reply.status ?? 200, headers: cors, json: reply.body })
  })
  await page.goto(`/${hash}`)
  return opened
}
