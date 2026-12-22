import { expect, test } from 'vitest'
import { isIphoneApp } from './homeScreenApp'

test('only the iPhone home screen app sets navigator.standalone to true', () => {
  expect(isIphoneApp({ standalone: true })).toBe(true)
  expect(isIphoneApp({ standalone: false })).toBe(false)
  expect(isIphoneApp({})).toBe(false)
})
