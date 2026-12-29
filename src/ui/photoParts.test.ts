import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { BabyPhoto } from './BabyPhoto'
import { PhotoField } from './PhotoField'

const field = (props: Partial<Parameters<typeof PhotoField>[0]>) =>
  renderToStaticMarkup(createElement(PhotoField, { label: 'Photo', hint: 'A JPG or PNG photo, up to 25 MB.', onPick: () => {}, ...props }))

test('BabyPhoto shows the photo with its text, or a loading box while it has no address', () => {
  expect(renderToStaticMarkup(createElement(BabyPhoto, { src: 'blob:a', alt: 'Robin asleep', size: 'lg' }))).toContain('alt="Robin asleep"')
  const empty = renderToStaticMarkup(createElement(BabyPhoto, { src: '', alt: 'Robin asleep', size: 'lg' }))
  expect(empty).toContain('data-part="loading"')
  expect(empty).not.toContain('<img')
})

test('PhotoField names its button for no photo and for a photo', () => {
  expect(field({})).toContain('Add a photo')
  expect(field({})).not.toContain('<img')
  expect(field({ photoUrl: 'blob:a' })).toContain('Pick a different photo')
})

test('PhotoField ties the hint and the error to its button, and pending turns it off', () => {
  const out = field({ error: 'Please pick a JPEG or PNG.', pending: true })
  const button = /<button[^>]*>/.exec(out)?.[0] ?? ''
  const ids = /aria-describedby="([^"]*)"/.exec(button)?.[1]?.split(' ') ?? []
  expect(ids).toHaveLength(2)
  for (const id of ids) expect(out).toContain(`<p id="${id}"`)
  expect(button).toContain('disabled')
})
