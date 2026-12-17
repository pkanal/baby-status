import { expect, test } from 'vitest'
import { describedBy } from './fieldIds'

test('describedBy lists only the parts that exist, hint first and error last', () => {
  expect(describedBy('f', {})).toBeUndefined()
  expect(describedBy('f', { hint: 'Use your email' })).toBe('f-hint')
  expect(describedBy('f', { hint: 'h', error: 'e', extra: ['f-count'] })).toBe('f-hint f-count f-error')
})
