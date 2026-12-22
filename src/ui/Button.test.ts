import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { Button } from './Button'
import { Emoji } from './Emoji'

// Button uses no hooks of its own, so the tests call it as a plain function.
const html = (props: Parameters<typeof Button>[0]) => renderToStaticMarkup(Button(props))
const classes = (markup: string) => (/class="([^"]*)"/.exec(markup)?.[1] ?? '').split(' ')

test('a text button fills its container by default', () => {
  const out = html({ children: 'Next stage' })
  expect(out).toContain('data-width="full"')
  expect(classes(out)).toContain('w-full')
  expect(out).not.toContain('aria-label')
})

test('an icon-only button is a 48 px square with a name for screen readers', () => {
  const out = html({ label: 'Move up', children: Emoji({ children: '⬆️' }) })
  expect(out).toContain('aria-label="Move up"')
  expect(out).toContain('data-width="fit"')
  expect(classes(out)).toEqual(expect.arrayContaining(['size-icon-button']))
  expect(classes(out)).not.toContain('w-full')
})

test('a text button can have a longer name for screen readers', () => {
  const out = html({ children: 'Remove', name: 'Remove Cousin Max' })
  expect(out).toContain('aria-label="Remove Cousin Max"')
  expect(out).toContain('data-width="full"')
})

test('pending disables the button and marks it busy', () => {
  const out = html({ children: 'Save', pending: true })
  expect(out).toContain('disabled')
  expect(out).toContain('aria-busy="true"')
})
