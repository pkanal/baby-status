// Flow tests: moving the stage forward and back. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { asParent, statusFixtures } from '@e2e/fixtures/status'
import { fixedTime, openState } from '@e2e/harness'
import { rpcCalls } from '@e2e/fixtures/flow'
import { states } from '@e2e/states'

test.describe('moving the stage', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('F25: a move sends the note, then calls get_status() once, and shows the toast', async ({ page }) => {
    const [calls, sent] = [rpcCalls(page), [] as unknown[]]
    page.on('request', (r) => r.url().endsWith('/rpc/next_stage') && r.method() === 'POST' && sent.push(r.postDataJSON()))
    await openState(page, states.home.hash, { ...states.home.states['stage-moved'], steps: [] })
    await page.getByLabel('Short note (optional)').fill('All good')
    for (const name of ['Next stage: At the hospital', 'Yes, move it']) await page.getByRole('button', { name }).click()
    await expect(page.getByText('Stage moved')).toBeVisible()
    await expect(page.getByText('New update!'), 'an own move gives no "New update!" toast').toHaveCount(0)
    await expect(page.getByLabel('Short note (optional)'), 'the note is cleared').toHaveValue('')
    await page.waitForTimeout(300)
    expect(sent).toEqual([{ note: 'All good' }])
    expect(calls, 'one get_status() after the write').toEqual(['check_status', 'next_stage', 'get_status'])
  })

  test('Done when: "Back" and "Yes, go back" show the stage before, with no "Back" at the first stage', async ({ page }) => {
    const moved = states.home.states['stage-moved']
    const before = asParent({ ...statusFixtures(fixedTime).waiting, change_id: 3 })
    const back = { previous_stage: { status: 204, body: null }, get_status: { body: [before] } }
    await openState(page, states.home.hash, { ...moved, rpc: { check_status: moved.rpc.check_status, ...back }, steps: [] })
    for (const name of ['Back to: Waiting', 'Yes, go back']) await page.getByRole('button', { name }).click()
    await expect(page.getByRole('heading', { name: 'Waiting' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^Back to/ })).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Next stage: Labor started' }), 'focus moves off the hidden "Back"').toBeFocused()
  })

  test('Done when: no "Next stage" at the last stage, F37 for "Back", and no buttons for a guest', async ({ page, browser }) => {
    const last = asParent({ ...statusFixtures(fixedTime).labor, current_index: 3, stage: 'Baby is here!' })
    await openState(page, states.home.hash, { ...states.home.states.parent, rpc: { get_status: { body: [last] } } })
    const opener = page.getByRole('button', { name: 'Back to: At the hospital' })
    await opener.click()
    await expect(page.getByRole('button', { name: /^Next stage/ })).toHaveCount(0)
    await expect.poll(() => page.evaluate(() => document.activeElement?.closest('[role="alertdialog"]') != null), { message: 'F37: focus moves into the "Back" confirm', timeout: 1_000 }).toBe(true)
    await page.keyboard.press('Escape')
    await expect(opener, 'F37: focus goes back to "Back"').toBeFocused()
    const fresh = await browser.newContext({ baseURL: test.info().project.use.baseURL })
    const guest = await fresh.newPage()
    await openState(guest, states.home.hash, states.home.states.filled)
    await expect(guest.getByText('Stage 1 of 4')).toBeVisible()
    await expect(guest.getByRole('button', { name: /^(Next stage|Back to)/ })).toHaveCount(0)
    await fresh.close()
  })
})
