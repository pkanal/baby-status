import { useSetup } from '@/features/useSetup'
import { routes } from '@/app/routes'
import { parentsLine } from '@/features/setupSummary'
import { ErrorBox, Loading, Notice, Page, Stack, Text, TextLink } from '@/ui'
import { SignInSteps } from '@/screens/shared/SignInSteps'
import { DoneStep } from './DoneStep'
import { PageStep } from './PageStep'
import { ParentsStep } from './ParentsStep'
import { StagesStep } from './StagesStep'

/** Setup has 3 steps: the page, the stages and the parents. */
const steps = 3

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
          name={setup.settings.name}
          dueDate={setup.settings.dueDate}
          place={setup.settings.place}
          placeErrors={setup.placeErrors}
          total={steps}
          pending={setup.pending}
          error={setup.stepError}
          onPlaceChange={setup.placeChanged}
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
    case 'parents':
      return (
        <ParentsStep
          parents={setup.parents}
          total={steps}
          pending={setup.pending}
          error={setup.stepError}
          onAdded={setup.addedParent}
          onFinish={setup.finish}
        />
      )
    case 'done':
      return (
        <DoneStep
          pageName={setup.settings.name}
          dueDate={setup.settings.dueDate}
          place={setup.settings.place}
          stages={setup.labels}
          parents={parentsLine(setup.you, setup.parents)}
          secret={setup.secret}
        />
      )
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
