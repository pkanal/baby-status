// The push alert of the service worker (src/sw.ts). No real push service takes part: the browser's
// DevTools protocol delivers each test push, the same way as the Push button in DevTools.
import { expect, test, type BrowserContext, type Page, type Worker } from '@playwright/test'

// The full Chromium: the smaller headless one that the other tests use always refuses notifications.
test.use({ channel: 'chromium', serviceWorkers: 'allow', permissions: ['notifications'] })
test.skip(({ colorScheme }) => colorScheme !== 'light', 'An alert is the same in both themes.')
// One test at a time: the computer has one list of alerts, and tests in parallel browsers clear each other's.
test.describe.configure({ mode: 'default' })

/** Opens Install, which calls no server, and waits until the worker runs the page. */
async function openUnderWorker(page: Page, context: BrowserContext): Promise<Worker> {
  await page.goto('/#/install')
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null), 'the worker runs the page').toBe(true)
  const worker = context.serviceWorkers()[0]
  if (worker === undefined) throw new Error('No service worker runs.')
  return worker
}

async function deliverPush(page: Page, data: string) {
  const cdp = await page.context().newCDPSession(page)
  const ids: string[] = []
  cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => ids.push(...e.registrations.map((r) => r.registrationId)))
  await cdp.send('ServiceWorker.enable')
  await expect.poll(() => ids.length, 'the browser lists the worker').toBeGreaterThan(0)
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: new URL(page.url()).origin, registrationId: ids[0] ?? '', data })
}

const alerts = (page: Page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    return (await registration.getNotifications()).map(({ title, body, tag, icon }) => ({ title, body, tag, icon: new URL(icon).pathname }))
  })

/** A test cannot tap the phone's own banner, so it sends the worker the event of a tap. */
const tap = (worker: Worker) =>
  worker.evaluate(`(async () => {
    const [notification] = await self.registration.getNotifications()
    self.dispatchEvent(new NotificationEvent('notificationclick', { notification }))
  })()`)

test('the built worker listens for a push', async ({ page }) => {
  const worker = await (await page.request.get('/sw.js')).text()
  expect(worker).toMatch(/addEventListener\(["'`]push["'`]/)
  expect(worker).toMatch(/addEventListener\(["'`]notificationclick["'`]/)
})

test('a push shows an alert, and a new alert replaces the old one', async ({ page, context }) => {
  await openUnderWorker(page, context)
  // The text that DevTools fills in. It is not our JSON, and it still shows an alert.
  await deliverPush(page, 'Test push message from DevTools.')
  await expect.poll(() => alerts(page)).toMatchObject([{ title: 'Baby status' }])
  await deliverPush(page, '{"title":"Baby is here!","body":"Tap to see it."}')
  await expect.poll(() => alerts(page)).toEqual([{ title: 'Baby is here!', body: 'Tap to see it.', tag: 'status', icon: '/icons/icon-192.png' }])
})

test('a tap closes the alert and brings an open page to the status page', async ({ page, context }) => {
  const worker = await openUnderWorker(page, context)
  await deliverPush(page, '{"title":"Baby is here!"}')
  await expect.poll(() => alerts(page)).toHaveLength(1)
  await tap(worker)
  await expect(page).toHaveURL('/#/')
  expect(await alerts(page)).toEqual([])
})

test('a tap with no open page opens the status page', async ({ page, context }) => {
  const worker = await openUnderWorker(page, context)
  const origin = new URL(page.url()).origin
  await deliverPush(page, '{"title":"Baby is here!"}')
  await expect.poll(() => alerts(page)).toHaveLength(1)
  await page.close()
  // The browser opens a window only after a real tap, so the test records the address instead.
  await worker.evaluate('self.clients.openWindow = async (url) => { self.openedUrl = url; return null }')
  await tap(worker)
  await expect.poll(() => worker.evaluate('self.openedUrl')).toBe(`${origin}/#/`)
})
