// The page measures that screens.spec.ts uses, and the helpers of flows.spec.ts.
import type { Page, Route } from '@playwright/test'

/** F33: every visible button, link and input that is under 44 by 44 px. */
export function smallTargets(page: Page): Promise<string[]> {
  return page.locator('button:visible, a[href]:visible, input:visible, textarea:visible, select:visible').evaluateAll((els) =>
    els.flatMap((el) => {
      const r = el.getBoundingClientRect()
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30)
      return r.width < 44 || r.height < 44 ? [`${el.tagName.toLowerCase()} "${name}" ${Math.round(r.width)}x${Math.round(r.height)}`] : []
    }),
  )
}

/** F13: every visible input and textarea with a computed font size under 16 px. */
export function smallInputText(page: Page): Promise<string[]> {
  return page.locator('input:visible, textarea:visible').evaluateAll((els) =>
    els.flatMap((el) => {
      const size = parseFloat(getComputedStyle(el).fontSize)
      return size < 16 ? [`${el.getAttribute('name') ?? el.tagName.toLowerCase()} ${size}px`] : []
    }),
  )
}

/** F35: every full-width Button that is narrower than the content box of its container. */
export function narrowFullButtons(page: Page): Promise<string[]> {
  return page.locator('[data-part="button"][data-width="full"]:visible').evaluateAll((els) =>
    els.flatMap((el) => {
      const parent = el.parentElement
      if (parent === null) return []
      const s = getComputedStyle(parent)
      const inner = parent.clientWidth - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)
      const width = el.getBoundingClientRect().width
      return width + 1 < inner ? [`"${(el.textContent ?? '').trim()}" ${Math.round(width)} of ${Math.round(inner)} px`] : []
    }),
  )
}

/** F34: the page width at 320 px, which is more than 320 when the page scrolls sideways. */
export async function widthAt320(page: Page): Promise<number> {
  const before = page.viewportSize()
  await page.setViewportSize({ width: 320, height: before?.height ?? 844 })
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  if (before !== null) await page.setViewportSize(before)
  return width
}

/** F37: after one Tab, the focused control shows an outline or a ring. Null when nothing takes focus. */
export async function focusRing(page: Page): Promise<string | null> {
  await page.keyboard.press('Tab')
  return page.evaluate(() => {
    const el = document.activeElement
    if (el === null || el === document.body) return null
    const s = getComputedStyle(el)
    const outline = s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0
    const ring = s.boxShadow !== 'none' && s.boxShadow !== ''
    return outline || ring ? '' : `${el.tagName.toLowerCase()} "${(el.textContent ?? '').trim().slice(0, 30)}" shows no ring`
  })
}

/** F47: requests that go to an origin other than the page and the fake Supabase. */
export function outsideRequests(urls: string[], origins: string[]): string[] {
  return urls.filter((u) => !u.startsWith('data:') && !u.startsWith('blob:') && !origins.includes(new URL(u).origin))
}

// Helpers of the flow tests in flows.spec.ts.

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
