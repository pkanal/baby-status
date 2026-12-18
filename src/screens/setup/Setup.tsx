import { useSetup } from '@/features/useSetup'
import { routes } from '@/app/routes'
import { ErrorBox, Loading, Notice, Page, Stack, Text, TextLink } from '@/ui'
import { SignInSteps } from '@/screens/shared/SignInSteps'
import { DoneStep } from './DoneStep'
import { PageStep } from './PageStep'
import { StagesStep } from './StagesStep'

/** Setup has 2 steps. "Add a parent" adds step 3. */
const steps = 2

/** #/setup: the first person on a new copy signs in and becomes the first parent. */
export function Setup() {
  const setup = useSetup()

  switch (setup.step) {
    case 'loading':
      return (
        <Page title="Set up your page">
          <Loading label="Loading setup" rows={2} />
        </Page>
      )
    case 'error':
      return (
        <Page title="Set up your page">
          <ErrorBox text={setup.error ?? ''} onRetry={setup.retry} />
        </Page>
      )
    case 'closed':
      return (
        <Page variant="center">
          <Notice
            emoji="✅"
            title="This page is already set up"
            text="A parent set it up, so this setup screen is closed."
            note={
              <Stack gap="sm">
                <TextLink href={routes.signin.href}>Sign in if you are on the list</TextLink>
                <span>New here? Ask the parents for the shared link.</span>
              </Stack>
            }
          />
        </Page>
      )
    case 'page':
      return (
        <PageStep
          you={setup.you}
          name={setup.settings.name}
          dueDate={setup.settings.dueDate}
          total={steps}
          pending={setup.pending}
          error={setup.stepError}
          onNext={setup.savePage}
        />
      )
    case 'stages':
      return (
        <StagesStep
          stages={setup.stages}
          total={steps}
          canRemove={setup.canRemove}
          pending={setup.pending}
          error={setup.stepError}
          onRename={setup.edit.rename}
          onMove={setup.edit.move}
          onRemove={setup.edit.remove}
          onAdd={setup.edit.add}
          onNext={setup.saveStageList}
          onBack={setup.back}
        />
      )
    case 'done':
      return <DoneStep pageName={setup.settings.name} dueDate={setup.settings.dueDate} stages={setup.labels} you={setup.you} secret={setup.secret} />
    case 'signin':
      return (
        <SignInSteps
          kind="setup"
          title="Set up your page"
          subtitle="You’re the first one here, so you’ll be the page’s first parent. Enter your name and email, and we’ll send you a code."
          note={<Text>Only the first person to sign in can set up the page. After that, this screen goes away.</Text>}
          submitLabel="Start setup"
          onSignedIn={setup.claim}
        />
      )
  }
}
