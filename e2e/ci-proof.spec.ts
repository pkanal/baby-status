import { expect, test } from '@playwright/test'

// Temporary, for issue 87: shows that a failed light test fails the e2e job. The next commits remove it.
test('a test that fails in light only', ({ colorScheme }) => {
  expect(colorScheme).toBe('dark')
})
