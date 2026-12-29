import { expect, test } from 'vitest'
import { isIphoneApp, isIphoneBrowser } from './homeScreenApp'

test('only the iPhone home screen app sets navigator.standalone to true', () => {
  expect(isIphoneApp({ standalone: true })).toBe(true)
  expect(isIphoneApp({ standalone: false })).toBe(false)
  expect(isIphoneApp({})).toBe(false)
})

test('an iPhone browser sets navigator.standalone to false, and other phones do not set it', () => {
  expect(isIphoneBrowser({ standalone: false })).toBe(true)
  expect(isIphoneBrowser({ standalone: true })).toBe(false)
  expect(isIphoneBrowser({})).toBe(false)
})
