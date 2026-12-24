import type { Page } from '@playwright/test'

/** The fake Supabase URL of the e2e build. No request ever leaves the browser. */
export const supabaseUrl = 'https://supabase.test'

/** The fixed clock of every screenshot. */
export const fixedTime = new Date('2026-12-01T10:00:00Z')

/** One fake reply. 'hang' never answers, for the loading state. 'offline' fails like a lost network. */
export type Reply = { status?: number; body: unknown } | 'hang' | 'offline'

/**
 * One step after the page opens: type in the field with this label, tap the button with this name,
 * or move the fixed clock to this ISO time, for example to let a code expire.
 */
export type Step = { fill: string; value: string } | { click: string } | { clock: string }

/** What a state shows. `screens.spec.ts` waits for its marker: a `data-part`, or the `ready` text. */
export type StateKind = 'loading' | 'error' | 'empty' | 'filled'

export type ScreenState = {
  /** One fake reply per SQL function that the screen calls. A call with no reply fails the test. */
  rpc: Record<string, Reply>
  /** One fake reply per sign-in call, by the path after /auth/v1/, for example 'otp' or 'verify'. */
  auth?: Record<string, Reply>
  /** Local storage before the page opens, for example a saved session. */
  storage?: Record<string, string>
  /** True for the page opened from the iPhone home screen: then `navigator.standalone` is true. */
  standalone?: true
  /** Steps after the page opens, in order, to reach a state that only a person's input shows. */
  steps?: Step[]
  /** The accessible name of a button that opens a dialog (F37). */
  dialog?: string
  /** What the state shows. A state named loading, error, empty or filled shows that kind unless this says otherwise. */
  shows?: StateKind
  /** Text that shows once a filled state is on screen. Every filled state has it. */
  ready?: string
}

const kinds: readonly string[] = ['loading', 'error', 'empty', 'filled'] satisfies StateKind[]
const isKind = (name: string): name is StateKind => kinds.includes(name)

/** The kind of a state: its `shows`, or its name when the name is a kind. */
export function kindOf(name: string, state: ScreenState): StateKind | undefined {
  if (state.shows !== undefined) return state.shows
  return isKind(name) ? name : undefined
}

/** The states of one route in e2e/states.ts (F31). */
export type RouteStates = {
  /** The hash to open, for example '#/' or '#/join/test-secret'. */
  hash: string
  /** True when the route shows a list. Then it has an empty state too. */
  list: boolean
  /** False when the route calls the server only after a person acts. Then it has no loading state. Default true. */
  loads?: boolean
  /** False when the route never calls the server, for example a page of steps. Then it has no error state. Default true. */
  fails?: boolean
  /** Each state by name. The name is in the screenshot file name: <route>.<state>.<theme>.png. */
  states: Record<string, ScreenState>
}

export type States = Record<string, RouteStates>

export type Opened = { requests: string[]; unexpected: string[] }

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST, GET, OPTIONS' }

/** Opens one state: fixed clock, fake Supabase, the page, then its steps. It records every request (F47). */
export async function openState(page: Page, hash: string, state: ScreenState): Promise<Opened> {
  const opened: Opened = { requests: [], unexpected: [] }
  page.on('request', (r) => opened.requests.push(r.url()))
  await page.clock.setFixedTime(fixedTime)
  if (state.standalone === true) await page.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }))
  if (state.storage !== undefined) {
    await page.addInitScript((items) => {
      for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v)
    }, state.storage)
  }
  await page.route(`${supabaseUrl}/**`, async (route) => {
    const req = route.request()
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors })
    const path = new URL(req.url()).pathname
    const rpc = /\/rest\/v1\/rpc\/([a-z_]+)$/.exec(path)?.[1]
    const auth = /\/auth\/v1\/([a-z_/]+)$/.exec(path)?.[1]
    const reply = rpc !== undefined ? state.rpc[rpc] : auth !== undefined ? state.auth?.[auth] : undefined
    if (reply === undefined) {
      opened.unexpected.push(req.url())
      return route.fulfill({ status: 500, headers: cors, json: { message: 'no_fixture' } })
    }
    if (reply === 'hang') return
    if (reply === 'offline') return route.abort('internetdisconnected')
    return route.fulfill({ status: reply.status ?? 200, headers: cors, json: reply.body })
  })
  await page.goto(`/${hash}`)
  for (const step of state.steps ?? []) {
    if ('fill' in step) await page.getByLabel(step.fill, { exact: true }).fill(step.value)
    else if ('click' in step) await page.getByRole('button', { name: step.click, exact: true }).click()
    else await page.clock.setFixedTime(new Date(step.clock))
  }
  return opened
}
