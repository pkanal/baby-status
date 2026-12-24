// Flow tests: a new code replaces a wrong one, and the iPhone app toast. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { authFixtures } from '@e2e/fixtures/auth'
import { fixedTime, openState } from '@e2e/harness'
import { states } from '@e2e/states'

test.describe('after a wrong code, a new code replaces the old one', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')
  for (const how of ['typed', 'pasted'] as const) {
    test(how, async ({ page }) => {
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

test.describe('in the iPhone app, "Welcome back" shows only after a sign-in', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')
  test('a saved session gets no toast', async ({ page }) => {
    const { steps: _signIn, auth: _codes, ...app } = states.signin.states['app-welcome-back']
    await openState(page, states.signin.hash, { ...app, storage: authFixtures(fixedTime).savedSession })
    await expect(page.getByText('Stage 1 of 4')).toBeVisible()
    await page.waitForTimeout(300)
    await expect(page.getByText('Welcome back'), 'no toast without a sign-in').toHaveCount(0)
  })
})
