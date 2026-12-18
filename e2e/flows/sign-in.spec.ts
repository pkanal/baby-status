// Flow tests: a new code replaces a wrong one. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { openState } from '@e2e/harness'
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
