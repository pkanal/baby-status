/** A code works for 1 hour (`otp_expiry` in supabase/config.jsonc). */
export const codeLifeMs = 60 * 60 * 1000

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
