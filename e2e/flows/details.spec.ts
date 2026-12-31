// Flow tests: a parent saves the birth details, and a guest sees them. The birth is the made-up one of mockup 71.
import { expect, test, type Page, type Route } from '@playwright/test'
import { reply, rpcCalls } from '@e2e/fixtures/flow'
import { drawPhoto, fakeStorage, photoAlt, photoFixtures, photoShown, pickFile, storageCalls } from '@e2e/fixtures/photo'
import { checkOf } from '@e2e/fixtures/updates'
import { fixedTime, openState } from '@e2e/harness'
import { states } from '@e2e/states'

const { home, details, setup } = states
const { born, bornParent, withDetails, withDetailsParent } = photoFixtures(fixedTime)
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) => page.getByLabel(name, { exact: true })
const robin = {
  name: 'Robin', weight_oz: 116, born_on: '2030-06-03', born_at: '04:12',
  place_name: 'Toronto', lat: 43.65, lng: -79.38, time_zone: 'America/Toronto',
  sun_sign: 'Gemini', moon_sign: 'Cancer', rising_sign: 'Taurus',
}

/** The answer of a function that gives nothing back. */
const saved = (route: Route) => route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' } })

/** The body of each call to this SQL function. */
function sentTo(page: Page, name: string): unknown[] {
  const sent: unknown[] = []
  page.on('request', (r) => r.url().endsWith(`/rpc/${name}`) && r.method() === 'POST' && sent.push(r.postDataJSON()))
  return sent
}

/** Types the birth of Robin. */
async function fillRobin(page: Page) {
  for (const [label, value] of [['Name', 'Robin'], ['Pounds', '7'], ['Ounces', '4'], ['Birth date', '2030-06-03'], ['Birth time (optional)', '04:12']] as const) await field(page, label).fill(value)
}

async function saveAndShare(page: Page) {
  // A toast can still cover the button, so the test presses a key.
  await button(page, 'Save and share').press('Enter')
  await button(page, 'Yes, share them').click()
}

/** A corrected latitude loses its error at once, and the longitude keeps its own. */
async function onlyLongitudeStays(page: Page) {
  await field(page, 'Latitude').fill('43.65')
  await expect(field(page, 'Latitude')).not.toHaveAttribute('aria-invalid', 'true')
  await expect(field(page, 'Longitude')).toHaveAttribute('aria-invalid', 'true')
}

/** The content that is wider than its box, in pixels: of the page and of an open confirm. */
const sideways = (page: Page) =>
  page.evaluate(() => [document.documentElement, ...document.querySelectorAll('[role="alertdialog"]')].map((box) => Math.max(0, box.scrollWidth - box.clientWidth)))

test.describe('the baby details', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')

  test('Done when: a parent types the birth, sees 3 signs before the save, and can change the details later', async ({ page }) => {
    const sent = sentTo(page, 'save_details')
    await openState(page, home.hash, { ...home.states.photo, rpc: { get_status: { body: [bornParent] }, check_status: { body: checkOf(bornParent) } } })
    await button(page, 'Add baby details').click()
    await expect(page.getByText('43.65, -79.38'), 'the place from setup').toBeVisible()
    for (const label of ['Birth date', 'Birth time (optional)']) await expect(field(page, label)).toHaveValue('')
    await fillRobin(page)
    await expect(page.getByText('3.29 kg')).toBeVisible()
    for (const sign of ['Sun in Gemini', 'Moon in Cancer', 'Rising in Taurus']) await expect(page.getByText(sign)).toBeVisible()
    expect(sent, 'nothing goes out before the save').toEqual([])

    await page.route('**/rest/v1/rpc/save_details', saved)
    await page.route('**/rest/v1/rpc/get_status', reply([{ ...withDetailsParent, photo_path: null, photo_alt: null }]))
    await button(page, 'Save and share').click()
    await expect(page.getByText('Share Robin\'s details?')).toBeVisible()
    await button(page, 'Yes, share them').click()
    await expect(page.getByText('Details shared')).toBeVisible()
    await expect(page.getByText('New update!')).toHaveCount(0)
    expect(sent).toEqual([robin])

    await button(page, 'Edit details').click()
    await expect(field(page, 'Birth time (optional)')).toHaveValue('04:12')
    await field(page, 'Ounces').fill('5')
    await field(page, 'Birth time (optional)').fill('')
    await expect(page.getByText('Rising in Taurus')).toHaveCount(0)
    await saveAndShare(page)
    await expect.poll(() => sent).toHaveLength(2)
    // The two empty values are not in the call, and the SQL function reads them as null.
    expect(sent[1]).toEqual({ ...robin, weight_oz: 117, born_at: undefined, rising_sign: undefined })
  })

  test('Done when: an open guest page in another time zone shows the details as typed, with no toast', async ({ browser }) => {
    const context = await browser.newContext({ baseURL: test.info().project.use.baseURL, timezoneId: 'Asia/Tokyo' })
    const page = await context.newPage()
    await page.clock.install({ time: fixedTime })
    await fakeStorage(page)
    await openState(page, home.hash, { ...home.states.photo, rpc: { get_status: { body: [born] }, check_status: { body: checkOf(born) } } })
    await expect(page.getByText('Note from Robin Example')).toBeVisible()
    for (const text of ['Arrived', 'Weight', 'Sun']) await expect(page.getByText(text, { exact: true })).toHaveCount(0)

    await page.route('**/rest/v1/rpc/check_status', reply(checkOf(withDetails)))
    await page.route('**/rest/v1/rpc/get_status', reply([withDetails]))
    await page.clock.runFor(30_000)
    for (const text of ['Meet Robin!', '7 lb 4 oz (3.29 kg)', 'Jun 3, 2030 at 4:12 AM', 'in Gemini', 'in Cancer', 'in Taurus']) await expect(page.getByText(text)).toBeVisible()
    await expect(page.getByText('Toronto'), 'a guest never sees the place').toHaveCount(0)
    await expect(page.getByText('New update!')).toHaveCount(0)
    await context.close()
  })

  test('Done when: with no birth time, a guest sees the date only, and no rising sign', async ({ page }) => {
    await fakeStorage(page)
    await openState(page, home.hash, home.states['born-v2-no-time'])
    await expect(page.getByText('Jun 3, 2030', { exact: true })).toBeVisible()
    await expect(page.getByText('in Cancer')).toBeVisible()
    await expect(page.getByText('Rising')).toHaveCount(0)
  })

  test('a name of 40 letters with no space breaks, so nothing scrolls sideways at 320 px', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await fakeStorage(page)
    const name = 'Robin'.repeat(8)
    await openState(page, home.hash, { ...home.states['born-v2'], rpc: { get_status: { body: [{ ...withDetails, baby_name: name }] } } })
    await expect(page.getByText(`${name}'s big three`)).toBeVisible()
    await expect(page.getByText(`Meet ${name}!`)).toBeVisible()
    expect(await sideways(page)).toEqual([0])

    await page.unrouteAll()
    await openState(page, details.hash, { ...details.states.preview, rpc: { get_status: { body: [{ ...withDetailsParent, baby_name: name }] } } })
    await page.reload()
    await button(page, 'Save and share').click()
    await expect(page.getByText(`Share ${name}'s details?`)).toBeVisible()
    expect(await sideways(page)).toEqual([0, 0])
  })

  test('a failed photo save keeps the text, and a retry sends the photo only', async ({ page }) => {
    const [calls, sent] = [rpcCalls(page), sentTo(page, 'save_details')]
    await fakeStorage(page)
    const failed = { status: 500, body: { message: 'broken' } }
    await openState(page, details.hash, { ...details.states.empty, rpc: { ...details.states.empty.rpc, check_status: { body: checkOf(bornParent) }, save_details: failed, save_photo: failed } })
    await fillRobin(page)
    await pickFile(page, { jpeg: await drawPhoto(page, 400, 300) })
    await photoShown(page)
    await field(page, 'Photo description').fill(photoAlt)
    await saveAndShare(page)
    const error = page.locator('[data-part="error-box"]')
    await expect(error).toBeVisible()
    expect(await storageCalls(page), 'with no saved details, no photo goes up').toEqual([])

    await page.route('**/rest/v1/rpc/save_details', saved)
    await saveAndShare(page)
    await expect.poll(() => calls).toContain('save_photo')
    await expect(error).toHaveText('Everyone now sees the details, but the photo did not save. Please try again.')
    await expect(field(page, 'Name')).toHaveValue('Robin')
    await expect(field(page, 'Photo description')).toHaveValue(photoAlt)

    await page.route('**/rest/v1/rpc/save_photo', reply(null))
    await page.route('**/rest/v1/rpc/get_status', reply([withDetailsParent]))
    await saveAndShare(page)
    await expect(page.getByText('Details shared')).toBeVisible()
    expect(sent, 'the failed one and the good one, and none for the last retry').toEqual([robin, robin])
  })

  test('Done when: a latitude or a longitude out of range shows an error, in the form and in setup', async ({ page }) => {
    const sent = sentTo(page, 'save_details')
    await openState(page, details.hash, details.states.empty)
    await button(page, 'Change').click()
    await field(page, 'Latitude').fill('90.5')
    await field(page, 'Longitude').fill('-181')
    await button(page, 'Save and share').click()
    for (const label of ['Latitude', 'Longitude']) await expect(field(page, label)).toHaveAttribute('aria-invalid', 'true')
    expect(sent).toEqual([])
    await onlyLongitudeStays(page)

    await page.unrouteAll()
    const welcome = setup.states.welcome
    const settings = sentTo(page, 'save_settings')
    await openState(page, setup.hash, welcome)
    await field(page, 'Latitude').fill('-91')
    await field(page, 'Longitude').fill('180.1')
    await button(page, 'Next').click()
    for (const label of ['Latitude', 'Longitude']) await expect(field(page, label)).toHaveAttribute('aria-invalid', 'true')
    expect(settings).toEqual([])
    await onlyLongitudeStays(page)
  })
})
