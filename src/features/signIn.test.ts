import { describe, expect, it } from 'vitest'
import { codeLifeMs, failedReason, resendWait, signInFailure } from './signIn'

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

describe('failedReason', () => {
  it('gives the telemetry reason, or null', () => {
    expect(failedReason('wrong_code')).toBe('wrong_code')
    expect(failedReason('code_expired')).toBe('expired')
    expect(failedReason('rate_limited')).toBe('rate_limited')
    expect(failedReason('network')).toBeNull()
    expect(failedReason('unknown')).toBeNull()
  })
})

describe('resendWait', () => {
  it('counts down from 60 s in whole seconds', () => {
    expect(resendWait(sent, sent)).toBe(60)
    expect(resendWait(sent, sent + 15_000)).toBe(45)
    expect(resendWait(sent, sent + 59_001)).toBe(1)
  })

  it('is 0 once 60 s pass', () => {
    expect(resendWait(sent, sent + 60_000)).toBe(0)
    expect(resendWait(sent, sent + codeLifeMs)).toBe(0)
  })
})
