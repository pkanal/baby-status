import { useEffect } from 'react'
import { routes } from '@/app/routes'
import { useSetup } from '@/features/useSetup'
import { ErrorBox, Loading, Notice, Page } from '@/ui'
import { SignInSteps } from '@/screens/shared/SignInSteps'
import { PageStep } from './PageStep'
import { StagesStep } from './StagesStep'

/** Setup has 2 steps. "Add a parent" adds step 3. */
const steps = 2

/** #/setup: the first person on a new copy signs in and becomes the first parent. */
export function Setup() {
  const setup = useSetup()

  // Until the done step lands, the home route comes after step 2.
  useEffect(() => {
    if (setup.step === 'done') window.location.hash = routes.home.href
  }, [setup.step])

  switch (setup.step) {
    case 'loading':
    case 'done':
      return (
        <Page>
          <Loading label="Loading setup" rows={2} />
        </Page>
      )
    case 'error':
      return (
        <Page>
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
            note="New here? Ask the parents for the shared link."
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
    case 'signin':
      return (
        <SignInSteps
          title="Set up your page"
          subtitle="You’re the first one here, so you’ll be the page’s first parent. Enter your name and email, and we’ll send you a code."
          note="Only the first person to sign in can set up the page. After that, this screen goes away."
          submitLabel="Start setup"
          onSignedIn={setup.claim}
        />
      )
  }
}
