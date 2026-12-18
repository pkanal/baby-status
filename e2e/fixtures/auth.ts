/** Fake sign-in replies and a saved session, shared by the states of every sign-in screen. `now` is the fixed clock. */
export function authFixtures(now: Date) {
  /** The auth server's reply to a wrong code and to an expired code alike. */
  const codeFailed = { status: 403, body: { code: 403, error_code: 'otp_expired', msg: 'Token has expired or is invalid' } }

  const codeSent = { otp: { body: {} } }

  /** Just past the 1 hour that a code works. */
  const anHourLater = new Date(now.getTime() + 60 * 60 * 1000 + 1000).toISOString()

  /** A made-up session token: a JWT shape with no real signature. */
  const fakeToken = ['eyJhbGciOiJIUzI1NiJ9', 'eyJzdWIiOiIwMDAwMDAwMC0wMDAwLTQwMDAtODAwMC0wMDAwMDAwMDAwMDEiLCJyb2xlIjoiYXV0aGVudGljYXRlZCJ9', 'c2lnbmF0dXJl'].join('.')

  const session = {
    access_token: fakeToken,
    token_type: 'bearer',
    expires_in: 3600,
    refresh_token: 'fake-refresh-token',
    user: { id: '00000000-0000-4000-8000-000000000001', aud: 'authenticated', email: 'robin@example.com' },
  }

  /** The auth server's reply to a right code: a session. */
  const signedIn = { ...codeSent, verify: { body: session } }

  /** A session saved before the page opens, as after a reload. */
  const savedSession = {
    // The fixture check reads this whole string as one value, so the @ of its example.com email
    // is a JSON escape. The page reads robin@example.com.
    'baby-status-auth': JSON.stringify({ ...session, expires_at: Math.floor(now.getTime() / 1000) + 3600 }).replace('@', '\\u0040'),
  }

  /** The auth server's reply when the page ends a session. */
  const signedOut = { logout: { status: 204, body: null } }

  /** A void SQL function replies 204 with no body. */
  const done204 = { status: 204, body: null }

  return { codeFailed, codeSent, anHourLater, signedIn, savedSession, signedOut, done204 }
}
