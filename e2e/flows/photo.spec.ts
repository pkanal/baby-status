// Flow tests: a parent adds, changes and removes the birth photo, and a guest sees it. Use openState() from @e2e/harness.
import { expect, test, type Page } from '@playwright/test'
import { reply, rpcCalls } from '@e2e/fixtures/flow'
import { drawPhoto, fakeStorage, newPath, photoAlt, photoFixtures, photoPath, photoShown, pickFile, storageCalls } from '@e2e/fixtures/photo'
import { saved } from '@e2e/fixtures/status'
import { checkOf } from '@e2e/fixtures/updates'
import { fixedTime, openState } from '@e2e/harness'
import { states } from '@e2e/states'

const { home, details } = states
const { born, bornParent, withPhoto, withPhotoParent, withDetailsParent } = photoFixtures(fixedTime)
const session = home.states.filled.storage
const photo = (page: Page) => page.getByRole('img', { name: photoAlt })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** Answers check_status and get_status with this row from now on. */
async function serve(page: Page, row: typeof born) {
  await page.route('**/rest/v1/rpc/check_status', reply(checkOf(row)))
  await page.route('**/rest/v1/rpc/get_status', reply([row]))
}

test.describe('the birth photo', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('Done when: an open page shows a new photo within 30 seconds, with no toast, and downloads it once', async ({ page }) => {
    await page.clock.install({ time: fixedTime })
    await fakeStorage(page)
    await openState(page, home.hash, { ...home.states.photo, rpc: { get_status: { body: [born] }, check_status: { body: checkOf(born) } } })
    await expect(page.getByText('Note from Robin Example')).toBeVisible()
    await expect(page.locator('img')).toHaveCount(0)

    await serve(page, withPhoto)
    await page.clock.runFor(30_000)
    await expect(photo(page), 'a screen reader reads the description').toBeVisible()
    const calls = rpcCalls(page)
    for (const checks of [1, 2]) {
      await page.clock.runFor(30_000)
      await expect.poll(() => calls, 'the page checks again').toHaveLength(checks)
    }
    // A new note loads the full status again, and the photo stays.
    await serve(page, { ...withPhoto, notes_changed_at: fixedTime.toISOString(), note_count: 121 })
    await page.clock.runFor(30_000)
    await expect(page.getByRole('link', { name: 'See all 121 notes' })).toBeVisible()
    expect(await storageCalls(page), 'F24: a refresh never downloads the photo again').toEqual([`GET ${photoPath}`])
    await expect(page.getByText('New update!')).toHaveCount(0)

    await serve(page, { ...withPhoto, notes_changed_at: '2026-12-01T10:05:00Z', photo_path: newPath })
    await page.clock.runFor(30_000)
    await expect.poll(() => storageCalls(page), 'a new photo loads').toEqual([`GET ${photoPath}`, `GET ${newPath}`])
    await serve(page, { ...born, notes_changed_at: '2026-12-01T10:06:00Z' })
    await page.clock.runFor(30_000)
    await expect(page.locator('img'), 'Done when: a removed photo leaves the page').toHaveCount(0)
  })

  test('Done when: a parent adds a photo and a description, and lands on the page with the toast', async ({ page }) => {
    const sent: unknown[] = []
    page.on('request', (r) => r.url().endsWith('/rpc/save_photo') && r.method() === 'POST' && sent.push(r.postDataJSON()))
    await fakeStorage(page)
    await openState(page, home.hash, { ...home.states.photo, rpc: { get_status: { body: [bornParent] }, check_status: { body: checkOf(bornParent) } } })
    await button(page, 'Add baby details').click()
    await button(page, 'Save and share').click()
    await expect(page.getByText('Please add a photo or a detail first.')).toBeVisible()

    await pickFile(page, { jpeg: await drawPhoto(page, 400, 300) })
    await photoShown(page)
    await button(page, 'Save and share').click()
    await expect(page.getByText('Please describe the photo.')).toBeVisible()
    await page.getByLabel('Photo description').fill(photoAlt)
    await expect(page.getByText('Please describe the photo.')).toHaveCount(0)
    await button(page, 'Save and share').click()
    await page.route('**/rest/v1/rpc/save_photo', reply(null))
    await serve(page, withPhotoParent)
    await button(page, 'Yes, share them').click()
    await expect(page.getByText('Details shared')).toBeVisible()
    await expect(photo(page)).toBeVisible()
    await expect(button(page, 'Edit details')).toBeVisible()
    await expect(page.getByText('New update!')).toHaveCount(0)
    const calls = await storageCalls(page)
    expect(calls).toEqual([expect.stringMatching(/^POST [0-9a-f-]{36}\.jpg$/), `GET ${photoPath}`])
    expect(sent).toEqual([{ path: calls[0]?.slice(5), alt: photoAlt }])
  })

  test('Done when: a parent picks a different photo, then removes it, and each old file goes', async ({ page }) => {
    const removals: string[] = []
    page.on('request', (r) => r.url().endsWith('/rpc/remove_photo') && removals.push(r.method()))
    await fakeStorage(page)
    await openState(page, details.hash, { ...details.states.preview, rpc: { ...details.states.preview.rpc, save_photo: { body: photoPath }, remove_photo: { body: photoPath }, check_status: { body: checkOf(withDetailsParent) } } })
    await photoShown(page)
    await expect(page.getByLabel('Photo description')).toHaveValue(photoAlt)
    await pickFile(page, { jpeg: await drawPhoto(page, 300, 400) })
    await expect(button(page, 'Pick a different photo')).toBeEnabled()
    await button(page, 'Save and share').click()
    await button(page, 'Yes, share them').click()
    await expect(page.getByText('Details shared')).toBeVisible()
    await expect.poll(() => storageCalls(page)).toContain(`DELETE ${photoPath}`)

    await button(page, 'Edit details').click()
    await expect(button(page, 'Remove photo')).toBeEnabled()
    await serve(page, { ...bornParent, notes_changed_at: fixedTime.toISOString() })
    // The toast can still cover the button, so the test presses a key.
    await button(page, 'Remove photo').press('Enter')
    await expect(page.getByText('Nobody on the page can see it after that.')).toBeVisible()
    await button(page, 'Cancel').click()
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.locator('img'), 'Cancel keeps the photo').toBeVisible()
    expect(removals, 'Cancel calls no server function').toEqual([])
    await button(page, 'Remove photo').press('Enter')
    await button(page, 'Yes, remove it').click()
    await expect(page.getByText('Photo removed')).toBeVisible()
    await expect(page.locator('img')).toHaveCount(0)
    await expect(page.getByLabel('Name', { exact: true }), 'the form stays open with its text').toHaveValue('Robin')
    await expect(button(page, 'Save and share'), 'the focus moves off the hidden button').toBeFocused()
    await expect.poll(async () => (await storageCalls(page)).filter((call) => call === `DELETE ${photoPath}`)).toHaveLength(2)
  })

  test('Done when: a guest, a parent on a closed page and a parent before the last stage cannot open the form', async ({ page }) => {
    await fakeStorage(page)
    for (const row of [withPhoto, { ...withPhotoParent, closed: true }, { ...bornParent, current_index: 2, stage: 'At the hospital' }]) {
      await page.unrouteAll()
      await openState(page, details.hash, { ...details.states.empty, rpc: { get_status: { body: [row] }, check_status: { body: [{ ...checkOf(row)[0], closed: row.closed }] } } })
      await page.reload()
      await expect(page.getByText('Notes from everyone')).toBeVisible()
      await expect(page.getByRole('button', { name: /details$/ })).toHaveCount(0)
      if (row.stage === born.stage) await expect(photo(page), 'the photo stays, also after close').toBeVisible()
    }
  })

  test('a photo that does not load leaves the page as it is, and tries 3 times, then again when the phone is online', async ({ page }) => {
    await page.clock.install({ time: fixedTime })
    await fakeStorage(page, { works: false })
    await openState(page, home.hash, { ...home.states.photo, storage: { ...session, ...saved(withPhoto) }, rpc: { check_status: { body: checkOf(withPhoto) } } })
    await expect.poll(() => storageCalls(page)).toEqual([`GET ${photoPath}`])
    await expect(page.locator('[data-part="loading"], [data-part="error-box"], img')).toHaveCount(0)
    await expect(page.getByText('Note from Robin Example')).toBeVisible()
    const checks = rpcCalls(page)
    for (const [done, tries] of [[1, 2], [2, 3], [3, 3]] as const) {
      // openState() stops the clock at one time, so each check gets its own time here.
      await page.clock.setFixedTime(new Date(fixedTime.getTime() + done * 30_000))
      await page.clock.runFor(30_000)
      await expect.poll(() => checks, 'the page checks again').toHaveLength(done)
      await expect.poll(() => storageCalls(page), 'each check tries again, up to 3 tries').toHaveLength(tries)
    }
    await page.evaluate(() => window.dispatchEvent(new Event('online')))
    await expect.poll(() => storageCalls(page), 'it tries once more').toHaveLength(4)
  })
})
