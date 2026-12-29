// Flow tests: a parent update with no stage move. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { reply, rpcCalls } from '@e2e/fixtures/flow'
import { asParent, saved, statusFixtures } from '@e2e/fixtures/status'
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

  test('F25: "Post update" sends the text, moves no stage, calls get_status() once and shows one toast', async ({ page }) => {
    const [calls, sent] = [rpcCalls(page), [] as unknown[]]
    page.on('request', (r) => r.url().endsWith('/rpc/post_update') && r.method() === 'POST' && sent.push(r.postDataJSON()))
    await openState(page, home.hash, home.states['update-posted'])
    await expect(page.getByText('Everyone can see it now. The stage did not move.')).toBeVisible()
    await expect(page.getByText('New update!'), 'an own update gives no "New update!" toast').toHaveCount(0)
    await expect(page.getByText(`“${body}”`), 'the parent sees the update').toBeVisible()
    await expect(page.getByRole('heading', { name: 'Labor started' })).toBeVisible()
    await expect(page.getByLabel('Short note (optional)'), 'the text is cleared').toHaveValue('')
    await expect(page.getByRole('button', { name: 'Post update' }), 'focus is back on the button').toBeFocused()
    await page.waitForTimeout(300)
    expect(sent).toEqual([{ body }])
    expect(calls, 'one get_status() after the write').toEqual(['check_status', 'post_update', 'get_status'])
  })

  test('a blank update sends nothing, and typing clears the error', async ({ page }) => {
    const calls = rpcCalls(page)
    await openState(page, home.hash, home.states['update-empty'])
    const error = page.locator('[data-part="error-box"]')
    await expect(error).toHaveText('Please write something first.')
    await page.getByLabel('Short note (optional)').fill('Hi')
    await expect(error).toHaveCount(0)
    expect(calls).toEqual(['get_status'])
  })

  test('F30: while an update sends, no button works, so a double tap sends one', async ({ page }) => {
    const calls = rpcCalls(page)
    const typed = home.states['update-typed']
    await openState(page, home.hash, { ...typed, rpc: { ...typed.rpc, post_update: 'hang' } })
    await page.getByRole('button', { name: 'Post update' }).dblclick()
    for (const name of ['Post update', 'Next stage: At the hospital', 'Back to: Waiting']) await expect(page.getByRole('button', { name })).toBeDisabled()
    expect(calls.filter((name) => name === 'post_update')).toHaveLength(1)
  })

  test('a refused update shows the error and keeps its text', async ({ page }) => {
    const refused = { status: 400, body: { code: 'P0001', message: 'note_rate_limit' } }
    const posted = home.states['update-posted']
    await openState(page, home.hash, { ...posted, rpc: { ...posted.rpc, get_status: { body: [asParent(before)] }, post_update: refused } })
    await expect(page.locator('[data-part="error-box"]')).toHaveText('You posted 10 notes this hour. Try again later.')
    await expect(page.getByLabel('Short note (optional)')).toHaveValue(body)
  })

  test('Done when: at the last stage, a parent posts an update and the arrival time stays', async ({ page }) => {
    const born = { ...statusFixtures(fixedTime).born, role: 'parent' }
    const updated = { ...born, update_body: body, update_at: fixedTime.toISOString() }
    const posted = home.states['update-posted']
    await openState(page, home.hash, { ...posted, storage: { ...posted.storage, ...saved(born) }, rpc: { ...posted.rpc, check_status: { body: checkOf(born) }, get_status: { body: [updated] } } })
    await expect(page.getByText('Update posted')).toBeVisible()
    await expect(page.getByText(`“${body}”`)).toBeVisible()
    await expect(page.getByText(/^Baby Bean arrived on .*:50/)).toBeVisible()
  })

  test('Done when: a guest, a helper and a parent on a closed page see no "Post update"', async ({ page }) => {
    const { waiting, closed } = statusFixtures(fixedTime)
    for (const row of [waiting, { ...waiting, role: 'helper' }, { ...closed, role: 'parent' }]) {
      await page.unrouteAll()
      await openState(page, home.hash, { ...home.states.filled, rpc: { get_status: { body: [row] }, check_status: { body: checkOf(row) } } })
      await page.reload()
      await expect(page.getByText('Notes from everyone')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Post update' })).toHaveCount(0)
    }
  })
})
