// Flow tests: a parent update with no stage move. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { reply } from '@e2e/fixtures/flow'
import { saved } from '@e2e/fixtures/status'
import { checkOf, updateFixtures } from '@e2e/fixtures/updates'
import { fixedTime, openState } from '@e2e/harness'
import { states } from '@e2e/states'

const home = states.home
const { body, before, after } = updateFixtures(fixedTime)

test.describe('parent updates', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('Done when: an update shows on an open page within 30 seconds, with the toast', async ({ page }) => {
    await page.clock.install({ time: fixedTime })
    await openState(page, home.hash, { ...home.states.filled, rpc: { get_status: { body: [before] }, check_status: { body: checkOf(before) } } })
    await expect(page.getByText('“It’s starting! Heading out soon.”')).toBeVisible()

    await page.route('**/rest/v1/rpc/check_status', reply(checkOf(after)))
    await page.route('**/rest/v1/rpc/get_status', reply([after]))
    await page.clock.runFor(30_000)
    await expect(page.getByText(`“${body}”`)).toBeVisible()
    await expect(page.getByText('Note from Robin Example')).toHaveCount(1)
    await expect(page.getByText('New update!')).toBeVisible()
    await expect(page.getByText('Robin Example posted an update.')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Labor started' }), 'the stage did not move').toBeVisible()
  })

  test('a person who opens the page after the update sees it, with no toast', async ({ page }) => {
    const rpc = { get_status: { body: [after] }, check_status: { body: checkOf(after) } }
    await openState(page, home.hash, { ...home.states.filled, rpc, storage: { ...home.states.filled.storage, ...saved(before) } })
    await expect(page.getByText(`“${body}”`)).toBeVisible()
    await page.waitForTimeout(300)
    await expect(page.getByText('New update!')).toHaveCount(0)
  })

  test('Done when: an update has a "Parent" tag in the newest notes, and a guest note has none', async ({ page }) => {
    await openState(page, home.hash, home.states.update)
    const rows = page.getByRole('list', { name: 'Newest notes' }).getByRole('listitem')
    await expect(rows.filter({ hasText: body }).getByText('Parent', { exact: true })).toBeVisible()
    await expect(rows.filter({ hasText: 'Aunt Sam' }).getByText('Parent', { exact: true })).toHaveCount(0)
  })

  test('Done when: an update has a "Parent" tag in the full log', async ({ page }) => {
    await openState(page, states.notes.hash, states.notes.states.end)
    const rows = page.getByRole('list', { name: 'All notes' }).getByRole('listitem')
    await expect(rows.filter({ hasText: 'Robin Example' }).getByText('Parent', { exact: true })).toBeVisible()
    await expect(page.getByText('Parent', { exact: true })).toHaveCount(1)
  })
})
