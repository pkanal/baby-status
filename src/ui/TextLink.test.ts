import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { TextLink } from './TextLink'

// TextLink has no hooks, so the tests call it as a plain function.
const classes = (html: string) => (/class="([^"]*)"/.exec(html)?.[1] ?? '').split(' ')

test('with href, TextLink is a link to that href', () => {
  const html = renderToStaticMarkup(TextLink({ href: '#/signin', children: 'Sign in' }))
  expect(html).toMatch(/^<a href="#\/signin"[^>]*>Sign in<\/a>$/)
})

test('a row link has a box and a › that screen readers skip', () => {
  const html = renderToStaticMarkup(TextLink({ href: '#/', variant: 'row', children: 'See all' }))
  expect(html).toMatch(/>See all<span[^>]* aria-hidden="true">›<\/span><\/a>$/)
  expect(classes(html)).toEqual(expect.arrayContaining(['border-2', 'w-full']))
  expect(classes(html)).not.toContain('underline')
})

test('with onClick, TextLink is a button with the same look', () => {
  const link = renderToStaticMarkup(TextLink({ href: '#/', children: 'Go back' }))
  const button = renderToStaticMarkup(TextLink({ onClick: () => undefined, children: 'Go back' }))
  expect(button).toMatch(/^<button type="button"[^>]*>Go back<\/button>$/)
  expect(classes(button)).toEqual(expect.arrayContaining(classes(link)))
})
