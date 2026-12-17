import { describe, expect, it } from 'vitest'
import { codeLifeMs, signInFailure } from './signIn'

const sent = 1_000_000

describe('signInFailure', () => {
  const expired = { name: 'AuthApiError', status: 403, code: 'otp_expired' }

  it('calls an otp_expired reply within the hour a wrong code', () => {
    expect(signInFailure(expired, sent, sent + 5_000)).toBe('wrong_code')
  })

  it('calls an otp_expired reply after the hour an expired code', () => {
    expect(signInFailure(expired, sent, sent + codeLifeMs)).toBe('code_expired')
  })

  it('reads a 403 with no code as a code failure', () => {
    expect(signInFailure({ status: 403 }, sent, sent)).toBe('wrong_code')
  })

  it('knows a rate limit by status or by code', () => {
    expect(signInFailure({ status: 429 }, sent, sent)).toBe('rate_limited')
    expect(signInFailure({ status: 400, code: 'over_email_send_rate_limit' }, sent, sent)).toBe('rate_limited')
  })

  it('knows a lost network', () => {
    expect(signInFailure({ name: 'AuthRetryableFetchError', status: 0 }, sent, sent)).toBe('network')
    expect(signInFailure({ name: 'AuthRetryableFetchError' }, sent, sent)).toBe('network')
  })

  it('calls anything else unknown', () => {
    expect(signInFailure({ status: 500, code: 'unexpected_failure' }, sent, sent)).toBe('unknown')
    expect(signInFailure('boom', sent, sent)).toBe('unknown')
    expect(signInFailure(null, sent, sent)).toBe('unknown')
  })
})
