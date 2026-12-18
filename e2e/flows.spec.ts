// Flow tests. Each feature issue adds its own here: the refresh timer (F24, F25, F26),
// the join secret (F42) and the cache (F43, F44). Use openState() from ./harness.
import { expect, test } from '@playwright/test'
import { openState } from './harness'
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

test.describe('after a deploy, a gone screen file reloads the page once', () => {
  const setupFile = '**/assets/Setup-*.js'
  const gone = { status: 404, contentType: 'text/html', body: '<h1>404</h1>' }

  test('the screen shows after one reload', async ({ page }, info) => {
    test.skip(info.project.name !== 'light', 'The flow is the same in both themes.')
    let asks = 0
    await page.route(setupFile, (route) => (++asks === 1 ? route.fulfill(gone) : route.continue()))
    const loads: string[] = []
    page.on('request', (r) => r.resourceType() === 'document' && loads.push(r.url()))
    await openState(page, states.setup.hash, states.setup.states.email)
    await expect(page.getByText('Set up your page')).toBeVisible()
    expect(loads, 'the first open and one reload').toHaveLength(2)
  })

  test('a file that stays gone shows an error box, after only one reload', async ({ page }, info) => {
    test.skip(info.project.name !== 'light', 'The flow is the same in both themes.')
    await page.route(setupFile, (route) => route.fulfill(gone))
    const loads: string[] = []
    page.on('request', (r) => r.resourceType() === 'document' && loads.push(r.url()))
    await openState(page, states.setup.hash, states.setup.states.email)
    await expect(page.getByText('This page did not load')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Try again', exact: true })).toBeVisible()
    expect(loads, 'the first open and one reload').toHaveLength(2)
  })
})
