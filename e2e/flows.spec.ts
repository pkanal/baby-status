// Flow tests. Each feature issue adds its own here: the refresh timer (F24, F25, F26),
// the join secret (F42). The cache checks (F43, F44) are in pwa.spec.ts. Use openState() from ./harness.
import { expect, test } from '@playwright/test'
import { fixtureNames } from './fixtures/names'
import { asParent, statusFixtures } from './fixtures/status'
import { fixedTime, openState } from './harness'
import { reply, rpcCalls, setVisible } from './fixtures/flow'
import { states } from './states'

test.describe('after a wrong code, a new code replaces the old one', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')
  for (const how of ['typed', 'pasted'] as const) {
    test(how, async ({ page }) => {
      await openState(page, states.setup.hash, states.setup.states['code-wrong'])
      await expect(page.getByText('That code didn’t work')).toBeVisible()
      const box = page.getByLabel('Enter your code', { exact: true })
      if (how === 'pasted') {
        await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
        await page.evaluate(() => navigator.clipboard.writeText('123456'))
      }
      await box.click()
      if (how === 'typed') await page.keyboard.type('123456')
      else await page.keyboard.press('ControlOrMeta+V')
      await expect(box, `a ${how} code replaces all 6 digits`).toHaveValue('123456')
    })
  }
})

test.describe('the toast code loads with the first message', () => {
  test.skip(({ colorScheme }) => colorScheme !== 'light', 'The flow is the same in both themes.')
  const done = states.setup.states.done

  test('the first message shows', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    const toastFiles: string[] = []
    page.on('request', (r) => {
      if (r.url().includes('/ToastLayer-')) toastFiles.push(r.url())
    })
    await openState(page, states.setup.hash, done)
    await expect(page.getByText('All set!')).toBeVisible()
    expect(toastFiles, 'no toast code before the first message').toEqual([])
    await page.getByRole('button', { name: 'Copy link' }).first().click()
    await expect(page.getByText('Link copied')).toBeVisible()
  })

  test('a failed load keeps the page', async ({ page }) => {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.route('**/ToastLayer-*.js', (route) => route.abort('internetdisconnected'))
    await openState(page, states.setup.hash, done)
    const failed = page.waitForEvent('requestfailed', (r) => r.url().includes('/ToastLayer-'))
    await page.getByRole('button', { name: 'Copy link' }).first().click()
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await failed
    // Without the catch, React drops the whole tree a few frames after the failed import.
    await page.waitForTimeout(300)
    expect(errors, 'the failed import does not crash the app').toEqual([])
    await expect(page.getByText('All set!')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Copy link' }).first()).toBeVisible()
  })
})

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

test('Done when, F42: a guest joins with the link, and the secret then stays only in the join call', async ({ page }) => {
  test.skip(test.info().project.name !== 'light', 'The flow is the same in both themes.')
  const sent: string[] = []
  page.on('request', (r) => sent.push(`${r.url()} ${r.postData() ?? ''}`))
  const named = states.join.states.name
  const status = { body: [statusFixtures(fixedTime).waiting] }
  await openState(page, states.join.hash, { ...named, rpc: { ...named.rpc, get_status: status } })
  await expect(page.getByText('What is your name?')).toBeVisible()
  const joined = [{ role: 'guest', first_join: true, you: fixtureNames[1], page_name: fixtureNames[2] }]
  await page.route('**/rest/v1/rpc/join', reply(joined))
  await page.getByLabel('Your name', { exact: true }).fill(fixtureNames[1])
  await page.getByRole('button', { name: 'Join' }).click()
  await expect(page.getByText(`Hi ${fixtureNames[1]}, you are in!`)).toBeVisible()
  const secret = states.join.hash.split('/')[2] ?? ''
  expect(await page.evaluate(() => window.location.hash), 'the address holds no secret').toBe('#/join')
  const stored = await page.evaluate(() => JSON.stringify([Object.entries(localStorage), Object.entries(sessionStorage)]))
  expect(stored.includes(secret), 'no storage holds the secret').toBe(false)
  expect(sent.filter((r) => r.includes(secret) && !r.includes('/rpc/join ')), 'only join() sends the secret').toEqual([])
  await page.getByRole('button', { name: 'See the status' }).click()
  await expect(page.getByText('Stage 1 of 4')).toBeVisible()
})
