// Flow tests: the refresh timer (F24, F25, F26) and the offline page (F32). Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { statusFixtures } from '@e2e/fixtures/status'
import { fixedTime, openState } from '@e2e/harness'
import { reply, rpcCalls, setVisible } from '@e2e/fixtures/flow'
import { states } from '@e2e/states'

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

  test('Done when: a move shows on an open page within 30 seconds, with the toast', async ({ page }) => {
    const { notesAt, waiting, labor } = statusFixtures(fixedTime)
    const filled = states.home.states.filled
    const before = { body: [{ change_id: waiting.change_id, notes_changed_at: notesAt, closed: false }] }
    await page.clock.install({ time: fixedTime })
    await openState(page, states.home.hash, { ...filled, rpc: { ...filled.rpc, check_status: before } })
    await expect(page.getByRole('heading', { name: 'Waiting' })).toBeVisible()

    // A parent moves the stage: the next check and the full status show the new move.
    await page.route('**/rest/v1/rpc/check_status', reply([{ change_id: labor.change_id, notes_changed_at: notesAt, closed: false }]))
    await page.route('**/rest/v1/rpc/get_status', reply([labor]))
    await expect(page.getByText('New update!')).toHaveCount(0)

    await page.clock.runFor(30_000)
    await expect(page.getByRole('heading', { name: 'Labor started' })).toBeVisible()
    await expect(page.getByText('New update!')).toBeVisible()
    await expect(page.getByText('The stage is now: Labor started')).toBeVisible()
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
