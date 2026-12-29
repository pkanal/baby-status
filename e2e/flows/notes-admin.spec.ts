// Flow tests: parents and helpers hide and show notes at #/notes. Use openState() from @e2e/harness.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { reply, rpcCalls } from '@e2e/fixtures/flow'
import { adminLog, notesPage } from '@e2e/fixtures/notesLog'
import { statusFixtures } from '@e2e/fixtures/status'
import { checkOf, updateFixtures } from '@e2e/fixtures/updates'
import { fixedTime, openState } from '@e2e/harness'
import { smallTargets, widthAt320 } from '@e2e/page-checks'
import { states } from '@e2e/states'

const log = states.notes
const admin = log.states.admin
const { all, hidden } = adminLog(fixedTime)
const listUrl = '**/rest/v1/rpc/list_notes'
const done = { status: 204, body: undefined }
const writes = { hide_note: done, show_note: done }
const tab = (page: Page, name: string) => page.getByRole('tab', { name })
const rows = (page: Page, list: string) => page.getByRole('list', { name: list }).getByRole('listitem')

/** Opens the admin notes, then the "Hidden" tab with these rows. */
async function openHidden(page: Page, body: unknown) {
  await openState(page, log.hash, { ...admin, rpc: { ...admin.rpc, ...writes } })
  await expect(tab(page, 'All (120)')).toBeVisible()
  await page.route(listUrl, reply(body))
  await tab(page, 'Hidden (2)').click()
}

// These 2 states need a tap on a tab, so they get their screenshot and page checks here (F31, F51).
for (const [name, body, ready] of [['admin-hidden', hidden, 'Show again'], ['admin-hidden-empty', [], 'No hidden notes.']] as const) {
  test(`notes ${name}`, async ({ page }, info) => {
    await openHidden(page, body)
    await expect(page.getByText(ready).first()).toBeVisible()
    await page.evaluate(() => document.fonts.ready.then(() => undefined))
    await page.screenshot({ path: `screens-out/notes.${name}.${info.project.name}.png`, animations: 'disabled', caret: 'hide' })
    const scan = await new AxeBuilder({ page }).analyze()
    expect.soft(scan.violations.map((v) => v.id), 'F36: axe finds no violations').toEqual([])
    expect.soft(await smallTargets(page), 'F33: 44 by 44 px').toEqual([])
    expect.soft(await widthAt320(page), 'F34: no sideways scroll at 320 px').toBeLessThanOrEqual(320)
  })
}

test.describe('admin notes', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('Done when: a parent opens "Notes" from the menu and hides a note', async ({ page }) => {
    const [calls, sent] = [rpcCalls(page), [] as unknown[]]
    page.on('request', (r) => r.url().endsWith('/rpc/hide_note') && r.method() === 'POST' && sent.push(r.postDataJSON()))
    const home = states.home.states.parent
    await openState(page, states.home.hash, { ...home, rpc: { ...admin.rpc, ...writes, check_status: 'hang' } })
    await page.getByRole('link', { name: 'Notes', exact: true }).click()
    await expect(page.getByRole('link', { name: 'Notes', exact: true })).toHaveAttribute('aria-current', 'page')
    await expect(rows(page, 'All notes')).toHaveCount(50)

    calls.length = 0
    const first = rows(page, 'All notes').first()
    await first.getByRole('button', { name: 'Hide' }).focus()
    await page.keyboard.press('Enter')
    await expect(first.getByText('Hidden', { exact: true })).toBeVisible()
    await expect(first.getByRole('button', { name: 'Show again' }), 'focus stays on the button').toBeFocused()
    await expect(tab(page, 'Hidden (3)')).toBeVisible()
    await expect(tab(page, 'All (120)')).toBeVisible()
    await page.waitForTimeout(300)
    expect(sent).toEqual([{ note_id: 120 }])
    expect(calls, 'F25: one get_status() after the write').toEqual(['hide_note', 'get_status'])
  })

  test('Done when: an open guest page drops a hidden note and a hidden update within 30 seconds', async ({ page }) => {
    const { body, before, after } = updateFixtures(fixedTime)
    const home = states.home.states.update
    await page.clock.install({ time: fixedTime })
    await openState(page, states.home.hash, { ...home, rpc: { get_status: { body: [after] }, check_status: { body: checkOf(after) } } })
    await expect(page.getByText(body)).toHaveCount(2)

    const gone = { ...before, notes_changed_at: fixedTime.toISOString() }
    await page.route('**/rest/v1/rpc/check_status', reply(checkOf(gone)))
    await page.route('**/rest/v1/rpc/get_status', reply([gone]))
    await page.clock.runFor(30_000)
    await expect(page.getByText(body), 'the update left the notes and the box next to the stage').toHaveCount(0)
    await expect(page.getByText('New update!')).toHaveCount(0)
  })

  test('Done when: "Hidden" lists only hidden notes, and "Show again" takes a note off it', async ({ page }) => {
    const sent: unknown[] = []
    page.on('request', (r) => /list_notes|show_note/.test(r.url()) && r.method() === 'POST' && sent.push(r.postDataJSON()))
    await openHidden(page, hidden)
    const list = rows(page, 'Hidden notes')
    await expect(list).toHaveCount(2)
    await expect(list.getByText('Hidden', { exact: true })).toHaveCount(2)
    await expect(page.getByRole('button', { name: /Load more/ })).toHaveCount(0)

    await list.first().getByRole('button', { name: 'Show again' }).focus()
    await page.keyboard.press('Enter')
    await expect(list).toHaveCount(1)
    await expect(list.getByRole('button'), 'focus goes to the next note').toBeFocused()
    await expect(tab(page, 'Hidden (1)')).toBeVisible()
    await list.getByRole('button').click()
    await expect(page.getByText('No hidden notes.')).toBeVisible()
    expect(sent).toEqual([{}, { only_hidden: true }, { note_id: 119 }, { note_id: 117 }])
  })

  test('"Load more" adds the next 50 to "All"', async ({ page }) => {
    await openState(page, log.hash, admin)
    const more = page.getByRole('button', { name: 'Load more (70 older)' })
    await expect(more).toBeVisible()
    await page.route(listUrl, reply(notesPage(fixedTime, 120, 71).map((row) => ({ ...row, hidden_total: 2 }))))
    await more.click()
    await expect(rows(page, 'All notes')).toHaveCount(100)
    await expect(tab(page, 'Hidden (2)')).toBeVisible()
  })

  test('a refused hide shows a toast, and the note stays', async ({ page }) => {
    await openState(page, log.hash, { ...admin, rpc: { ...admin.rpc, hide_note: { status: 400, body: { code: 'P0001', message: 'closed' } } } })
    const first = rows(page, 'All notes').first()
    await first.getByRole('button', { name: 'Hide' }).click()
    await expect(page.getByText('Could not hide the note')).toBeVisible()
    await expect(first.getByRole('button', { name: 'Hide' })).toBeEnabled()
    await expect(tab(page, 'Hidden (2)')).toBeVisible()
  })

  test('a tab that does not load shows the error, and "Try again" loads it', async ({ page }) => {
    await openState(page, log.hash, admin)
    await expect(tab(page, 'Hidden (2)')).toBeVisible()
    await page.route(listUrl, (route) => route.abort('internetdisconnected'))
    await tab(page, 'Hidden (2)').click()
    await expect(page.locator('[data-part="error-box"]')).toBeVisible()
    await page.route(listUrl, reply(hidden))
    await page.locator('[data-part="error-box"]').getByRole('button').click()
    await expect(rows(page, 'Hidden notes')).toHaveCount(2)
  })

  test('Done when: a guest, and a parent on a closed page, see no "Hide", and never download the admin view', async ({ page }) => {
    const { labor, closed } = statusFixtures(fixedTime)
    const files: string[] = []
    page.on('request', (r) => files.push(r.url()))
    for (const row of [labor, { ...closed, role: 'parent' }]) {
      await page.unrouteAll()
      await openState(page, log.hash, { ...log.states.filled, rpc: { ...log.states.filled.rpc, get_status: { body: [row] } } })
      await page.reload()
      await expect(rows(page, 'All notes')).toHaveCount(50)
      await expect(page.getByRole('button', { name: /Hide|Show again/ })).toHaveCount(0)
      await expect(page.getByRole('tab')).toHaveCount(0)
      await expect(page.getByRole('link', { name: '‹ Back to the status' })).toBeVisible()
    }
    expect(files.filter((url) => url.includes('AdminNotes'))).toEqual([])
  })

  test('a helper gets the tabs and "Hide", with "Back to the status" in place of the menu', async ({ page }) => {
    const helper = { ...statusFixtures(fixedTime).labor, role: 'helper' }
    await openState(page, log.hash, { ...admin, rpc: { get_status: { body: [helper] }, list_notes: { body: all } } })
    await expect(page.getByRole('button', { name: /^Hide/ })).toHaveCount(48)
    await expect(tab(page, 'All (120)')).toBeVisible()
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page.getByRole('link', { name: '‹ Back to the status' })).toBeVisible()
  })
})
