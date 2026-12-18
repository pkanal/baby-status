import { useState } from 'react'
import { joinSecret, routes } from '@/app/routes'
import { Row, Text, TextLink } from '@/ui'
import { JoinFlow } from './shared/JoinFlow'

/** #/join/<secret> a guest joins with the shared link: email, code, name, then the status. */
export function Join() {
  // Read once, so the secret stays in memory after the address drops it (F42).
  const [secret] = useState(() => joinSecret(window.location.hash))
  return (
    <JoinFlow
      secret={secret}
      title="Join to follow along"
      subtitle="Type your email. We email you a 6-digit code. There is no password."
      note={
        <Row>
          <Text>Joined before?</Text>
          <TextLink href={routes.signin.href}>Sign in</TextLink>
        </Row>
      }
      submitLabel="Next"
    />
  )
}
