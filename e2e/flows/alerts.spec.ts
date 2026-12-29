// Flow tests: turn alerts on and off on this phone. The phone is a fake (e2e/fixtures/push.ts).
import { expect, test } from '@playwright/test'
import { rpcCalls } from '@e2e/fixtures/flow'
import { fakePhone, phoneAddress } from '@e2e/fixtures/push'
import { openState } from '@e2e/harness'
import { states } from '@e2e/states'

test.describe('phone alerts on the status page', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  const { hash } = states.home
  const { 'alerts-off': off, 'alerts-on': on, closed } = states.home.states
  const done = { status: 204, body: null }
  const failed = { status: 500, body: null }

  test('Done when: a tap turns alerts on, and a second tap turns them off', async ({ page }) => {
    const [calls, sent] = [rpcCalls(page), [] as unknown[]]
    page.on('request', (r) => r.url().endsWith('_push_subscription') && r.method() === 'POST' && sent.push(r.postDataJSON()))
    await fakePhone(page, 'off')
    await openState(page, hash, { ...off, rpc: { ...off.rpc, save_push_subscription: done, remove_push_subscription: done } })
    await page.getByRole('button', { name: 'Turn on alerts' }).click()
    await expect(page.getByRole('heading', { name: 'Alerts are on' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Turn off alerts' }), 'focus is on the new button').toBeFocused()
    await page.getByRole('button', { name: 'Turn off alerts' }).click()
    await expect(page.getByRole('heading', { name: 'Phone alerts' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Turn on alerts' }), 'focus is on the new button').toBeFocused()
    expect(sent).toEqual([{ endpoint: phoneAddress, p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) }, { endpoint: phoneAddress }])
    expect(calls, 'F25: one get_status() after each write').toEqual([
      'get_status', 'save_push_subscription', 'get_status', 'remove_push_subscription', 'get_status',
    ])
  })

  test('when the server does not save the phone, alerts stay off and an error shows', async ({ page }) => {
    await fakePhone(page, 'off')
    await openState(page, hash, { ...off, rpc: { ...off.rpc, save_push_subscription: failed } })
    await page.getByRole('button', { name: 'Turn on alerts' }).click()
    await expect(page.locator('[data-part="error-box"]')).toHaveText('Something went wrong. Try again.')
    await expect(page.getByRole('button', { name: 'Turn on alerts' })).toBeEnabled()
  })

  test('when the server does not forget the phone, alerts stay on and an error shows', async ({ page }) => {
    await fakePhone(page, 'on')
    await openState(page, hash, { ...on, rpc: { ...on.rpc, remove_push_subscription: failed } })
    await page.getByRole('button', { name: 'Turn off alerts' }).click()
    await expect(page.locator('[data-part="error-box"]')).toHaveText('Something went wrong. Try again.')
    await expect(page.getByRole('button', { name: 'Turn off alerts' })).toBeEnabled()
  })

  test('a phone with alerts on saves itself again on open, for the person who is signed in now', async ({ page }) => {
    const calls = rpcCalls(page)
    await fakePhone(page, 'on')
    await openState(page, hash, on)
    await expect(page.getByRole('heading', { name: 'Alerts are on' })).toBeVisible()
    await expect.poll(() => calls.filter((name) => name === 'save_push_subscription')).toHaveLength(1)
  })

  test('a closed page shows no alerts panel', async ({ page }) => {
    await fakePhone(page, 'off')
    await openState(page, hash, closed)
    await expect(page.getByText('This page is closed')).toBeVisible()
    await expect(page.getByText('Phone alerts')).toHaveCount(0)
  })
})
