import { useState, type FormEvent } from 'react'
import { useSignIn, type ShownError } from '@/features/useSignIn'
import { Button, CodeField, ErrorBox, Field, Page, Panel, Text, TextLink } from '@/ui'

type SignInStepsProps = {
  /** The email step's title, subtitle and the line under the form. */
  title: string
  subtitle: string
  note: string
  /** The code step's submit button, for example "Start setup". */
  submitLabel: string
  /** Runs once the session starts, with the name from the email step. */
  onSignedIn: (name: string) => void
}

/** The email and code steps of every sign-in: Setup now, Join and SignIn later. */
export function SignInSteps({ title, subtitle, note, submitLabel, onSignedIn }: SignInStepsProps) {
  const signIn = useSignIn()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')

  if (signIn.step === 'email') {
    const submit = (e: FormEvent) => {
      e.preventDefault()
      void signIn.sendCode(name, email)
    }
    return (
      <Page title={title} subtitle={subtitle}>
        <form onSubmit={submit}>
          <Panel>
            <Field label="Your name" type="text" autoComplete="name" value={name} onChange={setName} placeholder="Sam" hint="Everyone who visits the page sees this." required />
            <Field label="Your email" type="email" autoComplete="email" value={email} onChange={setEmail} placeholder="you@example.com" hint="Only other parents can see this." required />
            {signIn.error !== null && <Shown error={signIn.error} />}
            <Button type="submit" pending={signIn.pending}>
              Email me a code
            </Button>
          </Panel>
        </form>
        <Text>{note}</Text>
      </Page>
    )
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    void signIn.verify(code).then((ok) => {
      if (ok) onSignedIn(signIn.name)
    })
  }
  const resend = () => {
    setCode('')
    signIn.resend()
  }
  const typed = (value: string) => {
    setCode(value)
    signIn.clearError()
  }
  return (
    <Page title="Check your email" subtitle={`We sent a 6-digit code to ${signIn.email}. It expires in 1 hour.`}>
      <form onSubmit={submit}>
        <Panel>
          <CodeField label="Enter your code" value={code} onChange={typed} invalid={signIn.error !== null} />
          {signIn.error !== null && <Shown error={signIn.error} />}
          <Button type="submit" pending={signIn.pending} disabled={code.length !== 6}>
            {submitLabel}
          </Button>
          <Button variant="neutral" size="sm" onClick={resend} disabled={signIn.wait > 0 || signIn.pending}>
            {signIn.wait > 0 ? `Resend code in ${signIn.wait}s` : 'Resend code'}
          </Button>
        </Panel>
      </form>
      <TextLink onClick={signIn.back}>Wrong email? Change it</TextLink>
    </Page>
  )
}

function Shown({ error }: { error: ShownError }) {
  return <ErrorBox title={error.title} text={error.text} />
}
