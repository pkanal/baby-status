import { useEffect } from 'react'
import { routes } from '@/app/routes'
import { useSession } from '@/features/useSession'
import { SignInSteps } from '@/screens/shared/SignInSteps'

/** #/setup: the first person on a new copy signs in. "First-parent setup" adds the setup steps. */
export function Setup() {
  const { signedIn } = useSession()

  // After the code, the session starts. Until "First-parent setup" lands, the home route comes next.
  useEffect(() => {
    if (signedIn) window.location.hash = routes.home.href
  }, [signedIn])

  return (
    <SignInSteps
      title="Set up your page"
      subtitle="You’re the first one here, so you’ll be the page’s first parent. Enter your name and email, and we’ll send you a code."
      note="Only the first person to sign in can set up the page. After that, this screen goes away."
      submitLabel="Start setup"
    />
  )
}
