import { expect, test } from 'vitest'
import { pushMessage } from './pushMessage'

const fallback = { title: 'Baby status', body: 'There is an update. Tap to see it.' }

test('reads the title and the body', () => {
  expect(pushMessage('{"title":"Baby is here!","body":"Tap to see it."}')).toEqual({ title: 'Baby is here!', body: 'Tap to see it.' })
})

test('a message with no body shows the title alone', () => {
  expect(pushMessage('{"title":"Baby is here!"}')).toEqual({ title: 'Baby is here!', body: '' })
})

test.each([undefined, '', 'Test push message from DevTools.', 'null', '"text"', '{}', '{"title":""}', '{"title":1}'])(
  'a push with no readable title still shows an alert: %s',
  (text) => {
    expect(pushMessage(text)).toEqual(fallback)
  },
)
