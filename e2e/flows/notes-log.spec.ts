// Flow tests: the full notes log at #/notes. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { reply, rpcCalls } from '@e2e/fixtures/flow'
import { notesPage } from '@e2e/fixtures/notesLog'
import { statusFixtures } from '@e2e/fixtures/status'
import { fixedTime, openState } from '@e2e/harness'
import { states } from '@e2e/states'

const log = states.notes

test.describe('the full notes log', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('Done when: "Load more" adds the next 50, and goes away after the last note', async ({ page }) => {
    const [calls, sent] = [rpcCalls(page), [] as unknown[]]
    page.on('request', (r) => r.url().endsWith('/rpc/list_notes') && r.method() === 'POST' && sent.push(r.postDataJSON()))
    await openState(page, log.hash, log.states.filled)
    const rows = page.getByRole('list', { name: 'All notes' }).getByRole('listitem')
    await expect(rows).toHaveCount(50)

    await page.route('**/rest/v1/rpc/list_notes', reply(notesPage(fixedTime, 120, 71)))
    await page.getByRole('button', { name: 'Load more (70 older)' }).click()
    await expect(rows).toHaveCount(100)

    await page.route('**/rest/v1/rpc/list_notes', reply(notesPage(fixedTime, 120, 21)))
    await page.getByRole('button', { name: 'Load more (20 older)' }).click()
    await expect(rows).toHaveCount(120)
    await expect(page.getByRole('button')).toHaveCount(0)
    await expect(page.getByText('120 notes, newest first. 50 at a time.')).toBeVisible()
    expect(sent).toEqual([{}, { before_id: 71 }, { before_id: 21 }])
    expect(calls.toSorted(), 'one get_status() on open, for the role').toEqual(['get_status', 'list_notes', 'list_notes', 'list_notes'])
  })

  test('Done when: "See all" opens the newest 50 at the top, and "Back to the status" goes back', async ({ page }) => {
    const home = states.home.states.notes
    await openState(page, states.home.hash, { ...home, rpc: { ...home.rpc, check_status: 'hang', ...log.states.filled.rpc } })
    await page.getByRole('link', { name: 'See all 120 notes', exact: true }).click()
    await expect(page.getByRole('listitem')).toHaveCount(50)
    expect(await page.evaluate(() => window.scrollY), 'the log opens at the top').toBe(0)
    await page.getByRole('link', { name: '‹ Back to the status' }).click()
    await expect(page.getByText('Notes from everyone')).toBeVisible()
    await expect(page).toHaveURL(/#\/$/)
  })

  test('with 3 notes or fewer, the status page has no "See all"', async ({ page }) => {
    const row = { ...statusFixtures(fixedTime).waiting, note_count: 3 }
    await openState(page, states.home.hash, { ...states.home.states.filled, rpc: { get_status: { body: [row] } } })
    await expect(page.getByText('3 notes', { exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: /See all/ })).toHaveCount(0)
  })

  test('F24: the log calls nothing on a timer', async ({ page }) => {
    const calls = rpcCalls(page)
    await page.clock.install({ time: fixedTime })
    await openState(page, log.hash, log.states.filled)
    await expect(page.getByText('120 notes, newest first. 50 at a time.')).toBeVisible()
    await page.clock.runFor(90_000)
    expect(calls.toSorted()).toEqual(['get_status', 'list_notes'])
  })

  test('a failed "Load more" keeps the notes, shows the error, and works on the next tap', async ({ page }) => {
    await openState(page, log.hash, log.states.filled)
    const more = page.getByRole('button', { name: 'Load more (70 older)' })
    await expect(more).toBeVisible()
    await page.route('**/rest/v1/rpc/list_notes', (route) => route.abort('internetdisconnected'))
    await more.click()
    await expect(page.locator('[data-part="error-box"]')).toBeVisible()
    await expect(page.getByRole('listitem')).toHaveCount(50)

    await page.route('**/rest/v1/rpc/list_notes', reply(notesPage(fixedTime, 120, 71)))
    await more.click()
    await expect(page.getByRole('listitem')).toHaveCount(100)
    await expect(page.locator('[data-part="error-box"]')).toHaveCount(0)
  })

  test('a person with no access goes to the status page, which sends them to sign in', async ({ page }) => {
    const { rpc, ...noRow } = states.home.states['no-row']
    await openState(page, log.hash, { ...noRow, rpc: { ...rpc, list_notes: rpc.get_status } })
    await expect(page.getByText('Type the email you joined with.')).toBeVisible()
  })
})
