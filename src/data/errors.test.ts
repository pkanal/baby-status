import { describe, expect, it } from 'vitest'
import { errorText, isErrorCode } from './errors'

describe('errorText', () => {
  it('gives the text for a known code', () => {
    expect(errorText('network')).toBe('You are offline. Check your connection and try again.')
  })

  it('gives the general text for an unknown code', () => {
    expect(errorText('no_such_code')).toBe('Something went wrong. Try again.')
    expect(errorText('toString')).toBe('Something went wrong. Try again.')
  })

  it('knows which codes it has', () => {
    expect(isErrorCode('unknown')).toBe(true)
    expect(isErrorCode('setup_closed_x')).toBe(false)
  })
})
