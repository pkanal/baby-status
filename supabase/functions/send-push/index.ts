// The push sender, a Supabase Edge Function (docs/architecture.md, "Later: push").
// For now it only checks that the deploy set its secrets. #59 adds the sending.
// Anyone can call it, because config.jsonc turns the sign-in check off. So it must never act on what a caller sends.
const names = ['VAPID_PUBLIC_KEY', 'VAPID_PRIVATE_KEY', 'VAPID_SUBJECT']

Deno.serve(() => {
  const missing = names.filter((name) => !Deno.env.get(name))
  if (missing.length === 0) return new Response('ok')
  // Names only. A secret never goes into a log line.
  console.error(`Missing secrets: ${missing.join(', ')}`)
  return new Response('not set up', { status: 500 })
})
