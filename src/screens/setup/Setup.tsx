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
      subtitle="No one has set up this page yet. You become its first parent. Type your name and email, and we email you a 6-digit code."
      note="This screen works one time only. After the first parent signs in, it closes for good."
      submitLabel="Start setup"
    />
  )
}
