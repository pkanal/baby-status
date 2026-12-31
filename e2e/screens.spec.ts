import { readdirSync, readFileSync } from 'node:fs'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { fakeStorage, photoShown, pickFile, statesWithPhoto, stateTooBig } from './fixtures/photo'
import { fakePhone, phones } from './fixtures/push'
import { kindOf, openState, supabaseUrl, type StateKind, type States } from './harness'
import { focusRing, narrowFullButtons, outsideRequests, smallInputText, smallTargets, widthAt320 } from './page-checks'
import { states } from './states'

/** One PNG per route, state and theme: <route>.<state>.<theme>.png. scripts/screenshots.mjs reads them. */
const shots = 'screens-out'
const built = 'dist-e2e'

const marker: Record<StateKind, string> = {
  loading: '[data-part="loading"]',
  error: '[data-part="error-box"]',
  empty: '[data-part="empty"]',
  filled: '',
}

async function waitForState(page: Page, kind: StateKind, ready: string | undefined) {
  if (kind !== 'filled') {
    await expect(page.locator(marker[kind]).first(), `F31: the ${kind} state shows ${marker[kind]}`).toBeVisible()
    return
  }
  await expect(page.getByText(ready ?? '').first(), `F31: the filled state shows "${ready}"`).toBeVisible()
  await expect(page.locator(`${marker.loading}, ${marker.error}`), 'F31: the filled state shows no loading or error').toHaveCount(0)
}

/** Dialogs move focus in, and give it back to the opener on close (F37). */
async function checkDialog(page: Page, opener: string) {
  const button = page.getByRole('button', { name: opener })
  await button.click()
  const inside = () => page.evaluate(() => document.activeElement?.closest('[role="alertdialog"], [role="dialog"]') != null)
  await expect.soft.poll(inside, { message: `F37: focus moves into the dialog that "${opener}" opens`, timeout: 1_000 }).toBe(true)
  await page.keyboard.press('Escape')
  await expect.soft(button, `F37: focus goes back to "${opener}"`).toBeFocused()
}

const all: States = states

for (const [route, entry] of Object.entries(all)) {
  test.describe(() => {
    // Setup shows the time zone of the phone, so its screenshots need the same one on every computer.
    if (route === 'setup') test.use({ timezoneId: 'America/Toronto' })
    for (const [name, state] of Object.entries(entry.states)) {
      // route-coverage.test.ts fails a state with no kind, so this skip never hides one.
      const kind = kindOf(name, state)
      if (kind === undefined) continue
      test(`${route} ${name}`, async ({ page }, info) => {
        const theme = info.project.name
        await fakePhone(page, phones[name] ?? 'off')
        const withPhoto = statesWithPhoto[`${route} ${name}`]
        if (withPhoto !== undefined) await fakeStorage(page, withPhoto)
        const opened = await openState(page, entry.hash, state)
        await waitForState(page, kind, state.ready)
        if (withPhoto !== undefined) await photoShown(page)
        if (`${route} ${name}` === stateTooBig) {
          await pickFile(page, { mb: 26 })
          await expect(page.getByText('This photo is 26 MB. Please pick a photo up to 25 MB.')).toBeVisible()
        }
        // A dialog that a step closed can still fade out, so wait until it is gone.
        await expect(page.locator('[role="alertdialog"][data-closed], [role="dialog"][data-closed]')).toHaveCount(0)

        // F18: the theme script set data-theme from the phone setting, and it follows a change.
        await expect.soft(page.locator('html'), 'F18: data-theme matches the phone setting').toHaveAttribute('data-theme', theme)

        // F51: one stable screenshot. Fixed clock, animations off, fonts loaded first.
        await page.evaluate(() => document.fonts.ready.then(() => undefined))
        // The alerts panel is the last part of a long page, so its states show the bottom of it.
        if (phones[name] !== undefined) await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
        await page.screenshot({ path: `${shots}/${route}.${name}.${theme}.png`, animations: 'disabled', caret: 'hide' })

        // F36: the structure rules do not change with the theme, so the dark run scans contrast only.
        const axe = new AxeBuilder({ page })
        const scan = await (theme === 'light' ? axe : axe.withRules(['color-contrast'])).analyze()
        expect.soft(scan.violations.map((v) => `${v.id}: ${v.nodes.length} nodes`), 'F36: axe finds no violations').toEqual([])

        expect.soft(await smallTargets(page), 'F33: buttons, links and inputs are at least 44 by 44 px').toEqual([])
        expect.soft(await smallInputText(page), 'F13: input text is at least 16 px').toEqual([])
        expect.soft(await narrowFullButtons(page), 'F35: each full-width Button fills its container').toEqual([])
        expect.soft(await widthAt320(page), 'F34: no sideways scroll at 320 px').toBeLessThanOrEqual(320)

        const ring = await focusRing(page)
        if (ring !== null) expect.soft(ring, 'F37: a focused control shows a ring').toBe('')
        if (state.dialog !== undefined) await checkDialog(page, state.dialog)

        const other = theme === 'light' ? 'dark' : 'light'
        await page.emulateMedia({ colorScheme: other })
        await expect.soft(page.locator('html'), 'F18: data-theme follows a change of the phone setting').toHaveAttribute('data-theme', other)

        const origin = new URL(page.url()).origin
        expect.soft(outsideRequests(opened.requests, [origin, supabaseUrl]), 'F47: requests go only to the page and Supabase').toEqual([])
        expect.soft(opened.unexpected, 'F31: every call has a reply in e2e/states.ts').toEqual([])
      })
    }
  })
}

test('built index.html: theme script, theme-color tags, font preload', async () => {
  test.skip(test.info().project.name !== 'light', 'The built files are the same for both themes.')
  const html = readFileSync(`${built}/index.html`, 'utf8')
  const head = html.slice(0, html.indexOf('</head>'))
  const script = head.indexOf("setAttribute('data-theme'")
  const style = head.search(/<link[^>]+rel="stylesheet"/)
  expect.soft(script > -1 && (style === -1 || script < style), 'F18: the theme script runs before the first stylesheet').toBe(true)
  for (const scheme of ['light', 'dark']) {
    const tag = new RegExp(`<meta name="theme-color" media="\\(prefers-color-scheme: ${scheme}\\)" content="#[0-9a-f]{6}"`)
    expect.soft(tag.test(head), `F20: a theme-color tag for ${scheme}`).toBe(true)
  }
  expect.soft(/<link rel="preload" href="[^"]*lexend-latin-wght\.woff2" as="font" type="font\/woff2" crossorigin/.test(head), 'F48: the font preload').toBe(true)
  const css = readdirSync(`${built}/assets`).filter((f) => f.endsWith('.css')).map((f) => readFileSync(`${built}/assets/${f}`, 'utf8')).join('')
  expect.soft(/@font-face\{[^}]*font-display:swap/.test(css), 'F48: @font-face sets font-display: swap').toBe(true)
})
