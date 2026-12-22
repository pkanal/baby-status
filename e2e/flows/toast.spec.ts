// Flow tests: the toast code loads with the first message. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { openState } from '@e2e/harness'
import { states } from '@e2e/states'

test.describe('the toast code loads with the first message', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')
  const done = states.setup.states.done

  test('the first message shows', async ({ page }) => {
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

  test('a failed load keeps the page', async ({ page }) => {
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
