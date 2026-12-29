import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test, vi } from 'vitest'
import { NoteForm } from './NoteForm'
import { sendNote } from './sendNote'

const render = (props: Partial<ComponentProps<typeof NoteForm>>) =>
  renderToStaticMarkup(
    createElement(NoteForm, { value: '', onChange: () => undefined, onSubmit: () => undefined, pending: false, hint: 'Everyone can see it.', max: 500, ...props }),
  )
const counterClasses = (html: string) => (/<p id="[^"]*-count" class="([^"]*)"/.exec(html)?.[1] ?? '').split(' ')

test('at max, the counter has the plain look', () => {
  const html = render({ value: 'a'.repeat(500) })
  expect(html).toContain('500 / 500 characters<')
  expect(counterClasses(html)).not.toContain('text-danger')
  expect(html).not.toContain('aria-invalid=')
})

test('over max, the counter is red and bold, and says so in words', () => {
  const html = render({ value: 'a'.repeat(501) })
  expect(html).toContain('501 / 500 characters, too long')
  expect(counterClasses(html)).toEqual(expect.arrayContaining(['text-danger', 'font-heading']))
  expect(html).toContain('aria-invalid="true"')
})

test('an error shows between the counter and the button', () => {
  const html = render({ error: 'You posted 10 notes this hour.' })
  const places = ['<textarea', '0 / 500 characters', 'data-part="error-box"', 'Post note'].map((part) => html.indexOf(part))
  expect(places).not.toContain(-1)
  expect(places).toEqual([...places].sort((a, b) => a - b))
  expect(html, 'the text box has the red border too').toContain('aria-invalid="true"')
  expect(render({})).not.toContain('data-part="error-box"')
})

test.each([
  ['', 'blank'],
  [' \n ', 'blank'],
  ['a'.repeat(501), 'too-long'],
])('a blank or over-long note calls no onSubmit', (value, problem) => {
  const onSubmit = vi.fn()
  expect(sendNote({ value, max: 500, pending: false, onSubmit })).toBe(problem)
  expect(onSubmit).not.toHaveBeenCalled()
})

test('a good note calls onSubmit once, and not while another one sends', () => {
  const onSubmit = vi.fn()
  expect(sendNote({ value: 'a'.repeat(500), max: 500, pending: false, onSubmit })).toBeNull()
  expect(sendNote({ value: 'Hi', max: 500, pending: true, onSubmit })).toBeNull()
  expect(onSubmit).toHaveBeenCalledTimes(1)
})
