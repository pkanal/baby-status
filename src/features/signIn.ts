/** A code works for 1 hour (`otp_expiry` in supabase/config.jsonc). */
export const codeLifeMs = 60 * 60 * 1000

/** One email can ask for a new code once every 60 seconds. */
export const resendGapMs = 60 * 1000

/** Why a sign-in call failed. `wrong_code` and `code_expired` are also error codes in errors.ts. */
export type SignInFailure = 'wrong_code' | 'code_expired' | 'rate_limited' | 'network' | 'unknown'

/** The parts of an auth-js error that the page reads. Never its message. */
type AuthFailure = { name?: string; status?: number; code?: string }

function asFailure(err: unknown): AuthFailure {
  return typeof err === 'object' && err !== null ? (err as AuthFailure) : {}
}

/**
 * The reason for a failed sign-in call. The auth server says `otp_expired` for a wrong code and
 * for an old code alike, so the time since the code was sent tells them apart.
 */
export function signInFailure(err: unknown, sentAt: number, now: number): SignInFailure {
  const e = asFailure(err)
  if (e.name === 'AuthRetryableFetchError' || e.status === 0) return 'network'
  if (e.status === 429 || e.code?.startsWith('over_') === true) return 'rate_limited'
  if (e.code === 'otp_expired' || e.status === 403) return now - sentAt >= codeLifeMs ? 'code_expired' : 'wrong_code'
  return 'unknown'
}

/** The `reason` field of the signin_failed event, or null for a failure it does not count. */
export function failedReason(failure: SignInFailure): 'wrong_code' | 'expired' | 'rate_limited' | null {
  if (failure === 'code_expired') return 'expired'
  if (failure === 'wrong_code' || failure === 'rate_limited') return failure
  return null
}

/** Whole seconds until a new code can go out. 0 means now. */
export function resendWait(sentAt: number, now: number): number {
  return Math.max(0, Math.ceil((sentAt + resendGapMs - now) / 1000))
}
