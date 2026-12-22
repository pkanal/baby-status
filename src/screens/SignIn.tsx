import { isIphoneApp } from '@/features/homeScreenApp'
import { Callout, Text } from '@/ui'
import { JoinFlow } from './shared/JoinFlow'

/**
 * #/signin a person on the list signs in: email, code, the name if needed, then the status.
 * The iPhone home screen app has its own storage, so a person signs in there once more.
 */
export function SignIn() {
  if (isIphoneApp()) {
    return (
      <JoinFlow
        secret={null}
        title="Sign in once more"
        subtitle="Type the same email as before. We email you a new code."
        top={
          <Callout title="You opened the home screen app">
            On iPhone, the app does not share Safari’s sign-in. You sign in here one time.
          </Callout>
        }
        note={null}
        codeNote={<Text>You stay the same person. Your name does not change.</Text>}
        submitLabel="Sign in"
        welcomeBack
      />
    )
  }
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
