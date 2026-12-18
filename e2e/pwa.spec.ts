// The service worker and the manifest (F43, F44). Only this file lets a service worker run:
// playwright.config.ts blocks it everywhere else.
import { expect, test, type Page } from '@playwright/test'
import { fixtureNames } from './fixtures/names'
import { openState } from './harness'
import { states } from './states'

test.use({ serviceWorkers: 'allow' })
test.skip(({ colorScheme }) => colorScheme !== 'light', 'The worker and the manifest are the same in both themes.')

/** Every URL in Cache Storage, in every cache. */
const cachedUrls = (page: Page) =>
  page.evaluate(async () => {
    const urls: string[] = []
    for (const name of await caches.keys()) {
      for (const req of await (await caches.open(name)).keys()) urls.push(req.url)
    }
    return urls
  })

test('F43: the service worker caches no Supabase call', async ({ page }) => {
  // The first load installs the worker. It then takes over the page, so the sign-in below passes through it.
  await openState(page, states.home.hash, states.home.states.filled)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
    if (navigator.serviceWorker.controller === null) {
      await new Promise((done) => navigator.serviceWorker.addEventListener('controllerchange', done, { once: true }))
    }
  })
  const setup = states.setup.states.page
  const opened = await openState(page, states.setup.hash, setup)
  await expect(page.getByText('Welcome!')).toBeVisible()
  expect(opened.requests.some((u) => u.includes('/auth/v1/verify')), 'the sign-in ran').toBe(true)
  expect(opened.requests.some((u) => u.includes('/rest/v1/rpc/')), 'the RPC calls ran').toBe(true)

  const urls = await cachedUrls(page)
  expect(urls.some((u) => new URL(u).pathname === '/index.html'), 'the worker precached the app shell').toBe(true)
  expect(urls.filter((u) => /\/(rest|auth)\/v1\//.test(u)), 'F43: no Supabase URL in Cache Storage').toEqual([])

  const worker = await (await page.request.get('/sw.js')).text()
  expect(worker, 'F43: no Supabase URL in the precache list').not.toMatch(/supabase|\/rest\/v1\/|\/auth\/v1\//)
})

test('F44: the manifest has the fixed generic names', async ({ page }) => {
  await page.goto('/')
  const href = await page.locator('link[rel="manifest"]').getAttribute('href')
  expect(href, 'F44: index.html links the manifest').not.toBeNull()
  const res = await page.request.get(href ?? '')
  const text = await res.text()
  const manifest: unknown = JSON.parse(text)
  expect(manifest, 'F44: the fixed name and short_name').toMatchObject({ name: 'Baby status', short_name: 'Baby status', display: 'standalone' })
  for (const name of fixtureNames) expect(text, 'F44: no page or person name in the manifest').not.toContain(name)

  const touch = await page.locator('link[rel="apple-touch-icon"]').getAttribute('href')
  const icons = [...text.matchAll(/"src":"([^"]+)"/g)].map((m) => `/${m[1] ?? ''}`)
  expect(icons, 'the manifest lists 3 icons').toHaveLength(3)
  for (const icon of [...icons, touch ?? 'no apple-touch-icon link']) {
    const got = await page.request.get(icon)
    expect(got.headers()['content-type'], `the icon ${icon} is a PNG`).toBe('image/png')
  }
})
