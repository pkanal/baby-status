import { useState, type FormEvent, type ReactNode } from 'react'
import { useSignIn, type ShownError } from '@/features/useSignIn'
import { Button, CodeField, ErrorBox, Field, Page, Panel, TextLink } from '@/ui'
import { JoinStopNotice } from './JoinStops'

type SignInStepsProps = {
  /**
   * `setup` asks for a name with the email. `join` asks for the email only, and checks it with
   * check_email() before a code goes out. Join and sign-in ask for the name after the code.
   */
  kind: 'setup' | 'join'
  /** The email step's title, subtitle and what goes under the form. */
  title: string
  subtitle: string
  note: ReactNode
  /** Above the email step's title, for example the note in the iPhone app. */
  top?: ReactNode
  /** Under the code step's form. */
  codeNote?: ReactNode
  /** The code step's submit button, for example "Start setup". */
  submitLabel: string
  /** Runs once the session starts, with the name from the email step. */
  onSignedIn: (name: string) => void
}

/** The email and code steps of every sign-in: Setup, Join and SignIn. */
export function SignInSteps({ kind, title, subtitle, note, top, codeNote, submitLabel, onSignedIn }: SignInStepsProps) {
  const signIn = useSignIn()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')

  const setup = kind === 'setup'

  if (signIn.step === 'removed') {
    return <JoinStopNotice stop="removed" email={signIn.email} />
  }

  if (signIn.step === 'email') {
    const submit = (e: FormEvent) => {
      e.preventDefault()
      void signIn.sendCode(name, email, !setup)
    }
    return (
      <Page title={title} subtitle={subtitle} top={top}>
        <form onSubmit={submit}>
          <Panel>
            {setup && <Field label="Your name" type="text" autoComplete="name" value={name} onChange={setName} placeholder="Sam" hint="Everyone who visits the page sees this." required />}
            <Field label="Your email" type="email" autoComplete="email" value={email} onChange={setEmail} placeholder="you@example.com" hint={setup ? 'Only other parents can see this.' : 'Only the parents see your email.'} required />
            {signIn.error !== null && <Shown error={signIn.error} />}
            <Button type="submit" pending={signIn.pending}>
              {setup ? 'Email me a code' : 'Send me a code'}
            </Button>
          </Panel>
        </form>
        {note}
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
      {codeNote}
      <TextLink onClick={signIn.back}>Wrong email? Change it</TextLink>
    </Page>
  )
}

function Shown({ error }: { error: ShownError }) {
  return <ErrorBox title={error.title} text={error.text} />
}
