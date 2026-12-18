import { Text } from '@/ui'
import { JoinFlow } from './shared/JoinFlow'

/** #/signin a person on the list signs in: email, code, the name if needed, then the status. */
export function SignIn() {
  return (
    <JoinFlow
      secret={null}
      title="Sign in"
      subtitle="Type the email you joined with. We email you a 6-digit code."
      note={
        <Text>
          For people already on the list, for example a parent or a person the parents added. New here? Ask the parents for
          the shared link.
        </Text>
      }
      submitLabel="Sign in"
    />
  )
}
