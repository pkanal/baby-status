// Flow tests: a guest joins with the link, and the join secret (F42). Use openState() from @e2e/harness.
import { expect, test } from '@playwright/test'
import { fixtureNames } from '@e2e/fixtures/names'
import { statusFixtures } from '@e2e/fixtures/status'
import { fixedTime, openState } from '@e2e/harness'
import { reply } from '@e2e/fixtures/flow'
import { states } from '@e2e/states'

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
