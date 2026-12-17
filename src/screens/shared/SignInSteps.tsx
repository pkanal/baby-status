import { useState, type FormEvent } from 'react'
import { useSignIn, type ShownError } from '@/features/useSignIn'
import { Button, ErrorBox, Field, Page, Panel, Text, TextLink } from '@/ui'

type SignInStepsProps = {
  /** The email step's title, subtitle and the line under the form. */
  title: string
  subtitle: string
  note: string
}

/** The email and code steps of every sign-in: Setup now, Join and SignIn later. */
export function SignInSteps({ title, subtitle, note }: SignInStepsProps) {
  const signIn = useSignIn()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')

  if (signIn.step === 'email') {
    const submit = (e: FormEvent) => {
      e.preventDefault()
      void signIn.sendCode(name, email)
    }
    return (
      <Page title={title} subtitle={subtitle}>
        <form onSubmit={submit}>
          <Panel>
            <Field label="Your name" type="text" autoComplete="name" value={name} onChange={setName} placeholder="For example: Aunt Sam" hint="Everyone on the page sees this name." required />
            <Field label="Your email" type="email" autoComplete="email" value={email} onChange={setEmail} placeholder="you@example.com" hint="Only the parents see your email." required />
            {signIn.error !== null && <Shown error={signIn.error} />}
            <Button type="submit" pending={signIn.pending}>
              Send me a code
            </Button>
          </Panel>
        </form>
        <Text>{note}</Text>
      </Page>
    )
  }

  return (
    <Page title="Check your email" subtitle={`We sent a 6-digit code to ${signIn.email}. The code works for 1 hour.`}>
      <TextLink onClick={signIn.back}>Wrong email? Go back</TextLink>
    </Page>
  )
}

function Shown({ error }: { error: ShownError }) {
  return <ErrorBox title={error.title} text={error.text} />
}
