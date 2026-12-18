import { AuthClient } from '@supabase/auth-js'

const url = import.meta.env.VITE_SUPABASE_URL ?? ''
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? ''

/** The one sign-in client. The session lives in local storage and refreshes itself. */
export const auth = new AuthClient({
  url: `${url}/auth/v1`,
  headers: { apikey: key },
  storageKey: 'baby-status-auth',
  persistSession: true,
  autoRefreshToken: true,
  detectSessionInUrl: false,
})

/** The signed-in person's access token, or null. */
export async function accessToken(): Promise<string | null> {
  const { data } = await auth.getSession()
  return data.session?.access_token ?? null
}

/** The signed-in person's email, or an empty string. */
export async function sessionEmail(): Promise<string> {
  const { data } = await auth.getSession()
  return data.session?.user.email ?? ''
}

/** Ends the session on this browser only. A failed request to the server still ends it here. */
export async function endSession(): Promise<void> {
  await auth.signOut({ scope: 'local' }).catch(() => undefined)
}
