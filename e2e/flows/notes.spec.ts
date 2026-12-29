// Flow tests: posting a note, and a note from another phone. Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { statusFixtures } from '@e2e/fixtures/status'
import { fixedTime, openState } from '@e2e/harness'
import { reply, rpcCalls } from '@e2e/fixtures/flow'
import { states } from '@e2e/states'

test.describe('notes on the status page', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('F25: a post sends the note, calls get_status() once, clears the form and keeps focus on it', async ({ page }) => {
    const [calls, sent] = [rpcCalls(page), [] as unknown[]]
    page.on('request', (r) => r.url().endsWith('/rpc/post_note') && r.method() === 'POST' && sent.push(r.postDataJSON()))
    await openState(page, states.home.hash, { ...states.home.states['note-posted'], steps: [] })
    const box = page.getByLabel('Write a note')
    await box.fill('Hello from us')
    await page.getByRole('button', { name: 'Post note' }).click()
    await expect(page.getByText('Everyone can see it now.')).toBeVisible()
    await expect(box, 'the form is cleared').toHaveValue('')
    await expect(box, 'focus is back on the text box').toBeFocused()
    await expect(page.getByRole('listitem').filter({ hasText: '1 min ago' }), 'the new note shows').toBeVisible()
    await page.waitForTimeout(300)
    expect(sent).toEqual([{ body: 'Hello from us' }])
    expect(calls, 'one get_status() after the write').toEqual(['check_status', 'post_note', 'get_status'])
  })

  test('F30: while a note sends, the button is disabled, so a double tap sends one', async ({ page }) => {
    const calls = rpcCalls(page)
    const { rpc, ...typing } = states.home.states['note-typing']
    await openState(page, states.home.hash, { ...typing, rpc: { ...rpc, post_note: 'hang' } })
    await page.getByRole('button', { name: 'Post note' }).dblclick()
    await expect(page.getByRole('button', { name: 'Post note' })).toBeDisabled()
    expect(calls.filter((name) => name === 'post_note')).toHaveLength(1)
  })

  test('Done when: over the limit, the error shows and the note keeps its text', async ({ page }) => {
    await openState(page, states.home.hash, states.home.states['note-rate-limit'])
    await expect(page.locator('[data-part="error-box"]')).toHaveText('You posted 10 notes this hour. Try again later.')
    await expect(page.getByLabel('Write a note')).toHaveValue('One more!')
    await expect(page.getByText('120 notes', { exact: true })).toBeVisible()
  })

  test('Done when: a note from another phone shows on an open page within 30 seconds', async ({ page }) => {
    const { notesAt, notes, waiting } = statusFixtures(fixedTime)
    const row = { change_id: waiting.change_id, notes_changed_at: notesAt, closed: false }
    await page.clock.install({ time: fixedTime })
    await openState(page, states.home.hash, { ...states.home.states.filled, rpc: { get_status: { body: [waiting] }, check_status: { body: [row] } } })
    await expect(page.getByText('120 notes', { exact: true })).toBeVisible()

    const newer = { ...waiting, notes_changed_at: fixedTime.toISOString(), notes: [{ ...notes[0], id: 121, body: 'We are on our way!' }, ...notes.slice(0, 2)], note_count: 121 }
    await page.route('**/rest/v1/rpc/check_status', reply([{ ...row, notes_changed_at: newer.notes_changed_at }]))
    await page.route('**/rest/v1/rpc/get_status', reply([newer]))
    await page.clock.runFor(30_000)
    await expect(page.getByText('We are on our way!')).toBeVisible()
    await expect(page.getByText('121 notes', { exact: true })).toBeVisible()
    await expect(page.getByText('New update!'), 'a note is not a stage move').toHaveCount(0)
  })

  test('a note on 3 lines shows on 3 lines', async ({ page }) => {
    const { notes, waiting } = statusFixtures(fixedTime)
    const row = { ...waiting, notes: [{ ...notes[0], body: 'Hello!\nWe love you.\nSee you soon.' }] }
    await openState(page, states.home.hash, { ...states.home.states.filled, rpc: { get_status: { body: [row] } } })
    const body = page.getByText('We love you.')
    await expect(body).toBeVisible()
    expect(await body.innerText()).toBe('Hello!\nWe love you.\nSee you soon.')
  })

  test('a parent sees the notes and no form', async ({ page }) => {
    await openState(page, states.home.hash, states.home.states['parent-notes'])
    await expect(page.getByText('120 notes', { exact: true })).toBeVisible()
    await expect(page.getByRole('list', { name: 'Newest notes' }).getByRole('listitem')).toHaveCount(3)
    await expect(page.getByLabel('Write a note')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Post note' })).toHaveCount(0)
  })

  test('a helper sees the guest page, with the guest text and the form', async ({ page }) => {
    const row = { ...statusFixtures(fixedTime).waiting, role: 'helper', notes: [], note_count: 0 }
    await openState(page, states.home.hash, { ...states.home.states.filled, rpc: { get_status: { body: [row] } } })
    await expect(page.locator('[data-part="empty"]')).toHaveText('No notes yet. Be the first to write one!')
    await expect(page.getByLabel('Write a note')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Post note' })).toBeVisible()
  })

  test('with no notes, a parent sees no "Be the first"', async ({ page }) => {
    await openState(page, states.home.hash, states.home.states['parent-notes-empty'])
    await expect(page.locator('[data-part="empty"]')).toHaveText('No notes yet.')
    await expect(page.getByLabel('Write a note')).toHaveCount(0)
  })

  test('a closed page shows the notes and no form', async ({ page }) => {
    await openState(page, states.home.hash, states.home.states.closed)
    await expect(page.getByText('120 notes', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Write a note')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Post note' })).toHaveCount(0)
  })
})
