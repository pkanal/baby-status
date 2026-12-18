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
