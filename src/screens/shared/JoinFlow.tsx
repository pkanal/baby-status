import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { routes } from '@/app/routes'
import { useJoin } from '@/features/useJoin'
import { Button, Callout, Emoji, ErrorBox, Field, Heading, Loading, notify, Page, Panel, Text, TextLink } from '@/ui'
import { JoinStopNotice } from './JoinStops'
import { SignInSteps } from './SignInSteps'

type JoinFlowProps = {
  /** The shared link secret, or null on the sign-in screen. */
  secret: string | null
  /** The email step's title, subtitle and what goes under the form. */
  title: string
  subtitle: string
  note: ReactNode
  /** Above the email step's title, and under the code step's form. */
  top?: ReactNode
  codeNote?: ReactNode
  /** The code step's submit button. */
  submitLabel: string
  /** In the iPhone app: after a sign-in by a person on the list, a "Welcome back" toast. */
  welcomeBack?: boolean
}

function go(href: string) {
  window.location.replace(href)
}

/** Join with the shared link, or sign in again: email, code, the name if needed, then the status. */
export function JoinFlow({ secret, title, subtitle, note, top, codeNote, submitLabel, welcomeBack = false }: JoinFlowProps) {
  const join = useJoin(secret)
  const { step, joined } = join
  // True after the code step. A session that was already there gets no toast.
  const [signedIn, setSignedIn] = useState(false)
  const onSignedIn = () => {
    setSignedIn(true)
    join.signedIn()
  }

  useEffect(() => {
    if (step === 'home' && welcomeBack && signedIn && joined !== null) {
      notify(`Welcome back, ${joined.you}`, 'success', 'You are signed in on this app now. Same person, no new account.')
    }
    if (step === 'home') go(routes.home.href)
    else if (step === 'setup') go(routes.setup.href)
    // F42: after a join, the address holds no secret. The welcome stays on this route.
    else if ((step === 'welcome' || step === 'welcome-parent') && secret !== null) go(routes.join.href)
  }, [step, secret, welcomeBack, signedIn, joined])

  switch (step) {
    case 'loading':
    case 'home':
    case 'setup':
      return (
        <Page title={title}>
          <Loading rows={2} />
        </Page>
      )
    case 'error':
      return (
        <Page title={title}>
          <ErrorBox text={join.error ?? ''} onRetry={join.retry} />
        </Page>
      )
    case 'signin':
      return (
        <SignInSteps kind="join" title={title} subtitle={subtitle} note={note} top={top} codeNote={codeNote} submitLabel={submitLabel} onSignedIn={onSignedIn} />
      )
    case 'name':
      return <NameStep email={join.email} pending={join.pending} error={join.nameError} onJoin={join.submitName} />
    case 'welcome':
      return <Welcome you={join.joined?.you ?? ''} pageName={join.joined?.pageName ?? ''} />
    case 'welcome-parent':
      return <ParentWelcome you={join.joined?.you ?? ''} pageName={join.joined?.pageName ?? ''} email={join.email} />
    default:
      return <JoinStopNotice stop={step} email={join.email} />
  }
}

type NameStepProps = { email: string; pending: boolean; error: string | null; onJoin: (name: string) => void }

function NameStep({ email, pending, error, onJoin }: NameStepProps) {
  const [name, setName] = useState('')
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onJoin(name)
  }
  return (
    <Page title="What is your name?" subtitle="Everyone on the page sees this name.">
      <form onSubmit={submit}>
        <Panel>
          <Field label="Your name" type="text" autoComplete="name" value={name} onChange={setName} placeholder="For example: Aunt Sam" hint="A nickname is fine." required />
          {error !== null && <ErrorBox text={error} />}
          <Button type="submit" pending={pending}>
            Join
          </Button>
        </Panel>
      </form>
      {email !== '' && <Text>Signed in as {email}.</Text>}
    </Page>
  )
}

/** The guest welcome after a first join. "Show me how" opens the home screen steps. */
function Welcome({ you, pageName }: { you: string; pageName: string }) {
  return (
    <Page variant="center">
      <Panel>
        <Emoji size="lg">👋</Emoji>
        <Heading level="page">Hi {you}, you are in!</Heading>
        <Text variant="lead">This page shows the latest news about {pageName}. Check it any time, no need to text.</Text>
        <Callout title="Tip">
          Add this page to your home screen so it is one tap away. On iPhone, you sign in once more in the app.
          <TextLink href={routes.install.href}>Show me how</TextLink>
        </Callout>
        <Button onClick={() => go(routes.home.href)}>See the status</Button>
      </Panel>
    </Page>
  )
}

/** The welcome after a first join as a parent that another parent added. */
function ParentWelcome({ you, pageName, email }: { you: string; pageName: string; email: string }) {
  return (
    <Page variant="center">
      <Panel>
        <Emoji size="lg">👋</Emoji>
        <Heading level="page">Hi {you}</Heading>
        <Text variant="lead">You are a parent on the {pageName} page. You can move the stage and manage people.</Text>
        <Text>A parent added {email}, so you got this role when you joined.</Text>
        <Button onClick={() => go(routes.home.href)}>Go to admin home</Button>
      </Panel>
    </Page>
  )
}
