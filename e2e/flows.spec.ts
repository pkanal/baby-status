// Flow tests. Each feature issue adds its own here: the refresh timer (F24, F25, F26),
// the join secret (F42) and the cache (F43, F44). Use openState() from ./harness.
import { expect, test, type Page } from '@playwright/test'
import { statusFixtures } from './fixtures/status'
import { fixedTime, openState } from './harness'
import { states } from './states'

test.describe('after a wrong code, a new code replaces the old one', () => {
  for (const how of ['typed', 'pasted'] as const) {
    test(how, async ({ page }, info) => {
      test.skip(info.project.name !== 'light', 'The flow is the same in both themes.')
      await openState(page, states.setup.hash, states.setup.states['code-wrong'])
      await expect(page.getByText('That code didn’t work')).toBeVisible()
      const box = page.getByLabel('Enter your code', { exact: true })
      if (how === 'pasted') {
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
        await page.evaluate(() => navigator.clipboard.writeText('123456'))
      }
      await box.click()
      if (how === 'typed') await page.keyboard.type('123456')
      else await page.keyboard.press('ControlOrMeta+V')
      await expect(box, `a ${how} code replaces all 6 digits`).toHaveValue('123456')
    })
  }
})

test.describe('the toast code loads with the first message', () => {
  const done = states.setup.states.done

  test('the first message shows', async ({ page }, info) => {
    test.skip(info.project.name !== 'light', 'The flow is the same in both themes.')
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    const toastFiles: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('/ToastLayer-')) toastFiles.push(r.url())
    })
    await openState(page, states.setup.hash, done)
    await expect(page.getByText('All set!')).toBeVisible()
    expect(toastFiles, 'no toast code before the first message').toEqual([])
    await page.getByRole('button', { name: 'Copy link' }).first().click()
    await expect(page.getByText('Link copied')).toBeVisible()
  })

  test('a failed load keeps the page', async ({ page }, info) => {
    test.skip(info.project.name !== 'light', 'The flow is the same in both themes.')
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.route('**/ToastLayer-*.js', (route) => route.abort('internetdisconnected'))
    await openState(page, states.setup.hash, done)
    const failed = page.waitForEvent('requestfailed', (r) => r.url().includes('/ToastLayer-'))
    await page.getByRole('button', { name: 'Copy link' }).first().click()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await failed
    // Without the catch, React drops the whole tree a few frames after the failed import.
    await page.waitForTimeout(300)
    expect(errors, 'the failed import does not crash the app').toEqual([])
    await expect(page.getByText('All set!')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy link' }).first()).toBeVisible()
  })
})

/** The SQL functions that the page calls, in order. Only POSTs, so CORS preflights do not count. */
function rpcCalls(page: Page): string[] {
  const calls: string[] = []
  page.on('request', (r) => {
    const name = /\/rest\/v1\/rpc\/([a-z_]+)$/.exec(new URL(r.url()).pathname)?.[1]
    if (r.method() === 'POST' && name !== undefined) calls.push(name)
  })
  return calls
}

/** Hides or shows the tab, as a phone does when a person switches apps. */
async function setVisible(page: Page, state: 'visible' | 'hidden') {
  await page.evaluate((s) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => s })
    document.dispatchEvent(new Event('visibilitychange'))
  }, state)
}

test.describe('the status refresh rule', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('F24: the timer calls only check_status(), and a hidden tab calls nothing', async ({ page }) => {
    const { notesAt } = statusFixtures(fixedTime)
    const filled = states.home.states.filled
    const check = { body: [{ change_id: 1, notes_changed_at: notesAt, closed: false }] }
    await page.clock.install({ time: fixedTime })
    const calls = rpcCalls(page)
    await openState(page, states.home.hash, { ...filled, rpc: { ...filled.rpc, check_status: check } })
    await expect(page.getByText('Stage 1 of 4')).toBeVisible()
    expect(calls, 'with no saved status, the page opens with get_status()').toEqual(['get_status'])

    for (const n of [1, 2]) {
      await page.clock.runFor(30_000)
      await expect.poll(() => calls.slice(1), { message: 'every 30 seconds: check_status() only' }).toEqual(
        Array.from({ length: n }, () => 'check_status'),
      )
    }

    await setVisible(page, 'hidden')
    await page.clock.runFor(120_000)
    expect(calls.slice(3), 'a hidden tab calls nothing').toEqual([])

    await setVisible(page, 'visible')
    await expect.poll(() => calls.slice(3), { message: 'back on screen, it checks at once' }).toEqual(['check_status'])
  })

  test('F24: with a saved status, the page opens with check_status() only', async ({ page }) => {
    const { notesAt } = statusFixtures(fixedTime)
    const offline = states.home.states.offline
    const check = { body: [{ change_id: 1, notes_changed_at: notesAt, closed: false }] }
    const calls = rpcCalls(page)
    await openState(page, states.home.hash, { ...offline, rpc: { check_status: check } })
    await expect(page.getByText('updated 40 min ago')).toBeVisible()
    await expect.poll(() => calls).toEqual(['check_status'])
  })

  test('F26: after no_access, local storage holds no saved status', async ({ page }) => {
    await openState(page, states.home.hash, states.home.states.removed)
    await expect(page.getByText('You no longer have access')).toBeVisible()
    expect(await page.evaluate(() => localStorage.getItem('baby-status-status'))).toBeNull()
  })

  test('F32: offline, the page shows the saved stage, its time and an error box', async ({ page }) => {
    await openState(page, states.home.hash, states.home.states.offline)
    await expect(page.locator('[data-part="error-box"]')).toContainText('Cannot reach the page')
    await expect(page.getByRole('heading', { name: 'Waiting' })).toBeVisible()
    await expect(page.getByText('updated 40 min ago')).toBeVisible()
  })
})
