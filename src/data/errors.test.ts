import { describe, expect, it } from 'vitest'
import { errorText, errorTitle, isErrorCode } from './errors'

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

describe('errorTitle', () => {
  it('gives the title of the code errors', () => {
    expect(errorTitle('wrong_code')).toBe('That code is not right')
    expect(errorTitle('code_expired')).toBe('This code expired')
    expect(errorText('code_expired')).toBe('Codes work for 1 hour. Tap "Send a new code" to get a new one.')
  })

  it('gives no title for other codes', () => {
    expect(errorTitle('network')).toBeUndefined()
    expect(errorTitle('no_such_code')).toBeUndefined()
  })
})
