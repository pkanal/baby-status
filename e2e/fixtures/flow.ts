// Helpers of the flow tests in flows.spec.ts: the calls a page makes, a fake reply, and tab
// visibility. They sit here, not in flows.spec.ts, so that file stays under 200 lines (S2).
import type { Page, Route } from '@playwright/test'

/** The SQL functions that the page calls, in order. Only POSTs, so CORS preflights do not count. */
export function rpcCalls(page: Page): string[] {
  const calls: string[] = []
  page.on('request', (r) => {
    const name = /\/rest\/v1\/rpc\/([a-z_]+)$/.exec(new URL(r.url()).pathname)?.[1]
    if (r.method() === 'POST' && name !== undefined) calls.push(name)
  })
  return calls
}

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }
/** A route handler that replies with this JSON, and answers the CORS preflight. */
export const reply = (json: unknown) => (route: Route) =>
  route.fulfill(route.request().method() === 'OPTIONS' ? { status: 204, headers: cors } : { status: 200, headers: cors, json })

/** Hides or shows the tab, as a phone does when a person switches apps. */
export async function setVisible(page: Page, state: 'visible' | 'hidden') {
  await page.evaluate((s) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s })
    document.dispatchEvent(new Event('visibilitychange'))
  }, state)
}
