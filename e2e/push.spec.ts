// The push alert of the service worker (src/sw.ts). No real push service takes part: the browser's
// DevTools protocol delivers each test push, the same way as the Push button in DevTools.
import { expect, test, type BrowserContext, type Page, type Worker } from '@playwright/test'
import { openState } from './harness'
import { states } from './states'

// The full Chromium: the smaller headless one that the other tests use always refuses notifications.
test.use({ channel: 'chromium', serviceWorkers: 'allow', permissions: ['notifications'] })
test.skip(({ colorScheme }) => colorScheme !== 'light', 'An alert is the same in both themes.')
// One test at a time: the computer has one list of alerts, and tests in parallel browsers clear each other's.
test.describe.configure({ mode: 'default' })

/** Opens the status page, signed in, and waits until the worker runs it. */
async function openUnderWorker(page: Page, context: BrowserContext): Promise<Worker> {
  await openState(page, states.home.hash, states.home.states.filled)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect(page.getByText(states.home.states.filled.ready)).toBeVisible()
  expect(await page.evaluate(() => navigator.serviceWorker.controller !== null), 'the worker runs the page').toBe(true)
  const worker = context.serviceWorkers()[0]
  if (worker === undefined) throw new Error('No service worker runs.')
  return worker
}

/**
 * Delivers one push and waits until the browser has shown the alert. A test reads the alerts only after that:
 * Chromium drops an alert for good when a page asks for the list while the alert is still opening.
 */
async function deliverPush(page: Page, worker: Worker, data: string) {
  await worker.evaluate(`self.shown = new Promise((resolve, reject) => {
    const { registration } = self
    registration.showNotification = (...args) => {
      delete registration.showNotification
      const showing = registration.showNotification(...args)
      showing.then(resolve, reject)
      return showing
    }
  })
  undefined`)
  const cdp = await page.context().newCDPSession(page)
  const ids: string[] = []
  cdp.on('ServiceWorker.workerRegistrationUpdated', (e) => ids.push(...e.registrations.map((r) => r.registrationId)))
  await cdp.send('ServiceWorker.enable')
  await expect.poll(() => ids.length, 'the browser lists the worker').toBeGreaterThan(0)
  await cdp.send('ServiceWorker.deliverPushMessage', { origin: new URL(page.url()).origin, registrationId: ids[0] ?? '', data })
  await worker.evaluate('self.shown')
}

const alerts = (page: Page) =>
  page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready
    return (await registration.getNotifications()).map((n) => ({
      title: n.title, body: n.body, tag: n.tag, icon: new URL(n.icon).pathname, renotify: 'renotify' in n && n.renotify,
    }))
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
  const worker = await openUnderWorker(page, context)
  // The text that DevTools fills in. It is not our JSON, and it still shows an alert.
  await deliverPush(page, worker, 'Test push message from DevTools.')
  expect(await alerts(page)).toMatchObject([{ title: 'Baby status' }])
  await deliverPush(page, worker, '{"title":"Baby is here!","body":"Tap to see it."}')
  expect(await alerts(page)).toEqual([{ title: 'Baby is here!', body: 'Tap to see it.', tag: 'status', icon: '/icons/icon-192.png', renotify: true }])
})

test('a tap closes the alert and brings an open page to the status page', async ({ page, context }) => {
  const worker = await openUnderWorker(page, context)
  // The person moves to another screen after the load, as a tap on a link does.
  await page.goto(`/${states.install.hash}`)
  await expect(page.getByText(states.home.states.filled.ready)).toBeHidden()
  await deliverPush(page, worker, '{"title":"Baby is here!"}')
  expect(await alerts(page)).toHaveLength(1)
  await tap(worker)
  await expect(page.getByText(states.home.states.filled.ready), 'the status page shows').toBeVisible()
  expect(await alerts(page)).toEqual([])
})

test('a tap keeps a half-typed note when the status page is open', async ({ page, context }) => {
  const worker = await openUnderWorker(page, context)
  const note = page.getByLabel('Write a note')
  await note.fill('Thinking of you')
  await deliverPush(page, worker, '{"title":"Baby is here!"}')
  await tap(worker)
  await expect.poll(() => alerts(page), 'the tap closes the alert').toEqual([])
  // Longer than the second that the worker waits for an answer, so a late reload also fails the test.
  await page.waitForTimeout(1_300)
  await expect(note).toHaveValue('Thinking of you')
})

test('a tap still opens the status page when the open page does not answer', async ({ page, context }) => {
  // A page of an older build: it does not listen to the worker.
  await page.addInitScript(() => {
    navigator.serviceWorker.addEventListener = () => undefined
  })
  const worker = await openUnderWorker(page, context)
  await page.goto(`/${states.install.hash}`)
  await expect(page.getByText(states.home.states.filled.ready)).toBeHidden()
  await deliverPush(page, worker, '{"title":"Baby is here!"}')
  await tap(worker)
  await expect(page.getByText(states.home.states.filled.ready), 'the status page shows').toBeVisible()
})

test('a tap with no open page opens the status page', async ({ page, context }) => {
  const worker = await openUnderWorker(page, context)
  const origin = new URL(page.url()).origin
  await deliverPush(page, worker, '{"title":"Baby is here!"}')
  expect(await alerts(page)).toHaveLength(1)
  await page.close()
  // The browser opens a window only after a real tap, so the test records the address instead.
  await worker.evaluate('self.clients.openWindow = async (url) => { self.openedUrl = url; return null }')
  await tap(worker)
  await expect.poll(() => worker.evaluate('self.openedUrl')).toBe(`${origin}/#/`)
})
