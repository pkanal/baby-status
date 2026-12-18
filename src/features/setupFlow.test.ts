import { describe, expect, it } from 'vitest'
import { afterClaimError, afterSetupOpen } from './setupFlow'

describe('afterSetupOpen', () => {
  it('signs in while setup is open, signed in or not', () => {
    expect(afterSetupOpen(true, false)).toBe('signin')
    expect(afterSetupOpen(true, true)).toBe('signin')
  })

  it('claims again for a signed-in person once setup is closed', () => {
    expect(afterSetupOpen(false, true)).toBe('resume')
  })

  it('shows closed to a person with no session', () => {
    expect(afterSetupOpen(false, false)).toBe('closed')
  })
})

describe('afterClaimError', () => {
  it('shows closed for setup_closed and an error for anything else', () => {
    expect(afterClaimError('setup_closed')).toBe('closed')
    expect(afterClaimError('network')).toBe('error')
    expect(afterClaimError('unknown')).toBe('error')
  })
})
