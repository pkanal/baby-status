import { joinLink, routes } from '@/app/routes'
import { pageLine, stagesLine } from '@/features/setupSummary'
import { Button, CopyLink, List, ListRow, notify, Page } from '@/ui'

type DoneStepProps = {
  pageName: string
  dueDate: string
  stages: string[]
  /** The first parent's name. "Add a parent" adds the others. */
  you: string
  secret: string
}

function copied(ok: boolean) {
  if (ok) notify('Link copied')
  else notify('Could not copy the link', 'error', 'Select the link and copy it by hand.')
}

function goHome() {
  window.location.hash = routes.home.href
}

/** The done step: a summary and the first shared link. */
export function DoneStep({ pageName, dueDate, stages, you, secret }: DoneStepProps) {
  return (
    <Page title="All set!" subtitle="Your page is ready. Send the shared link to your family.">
      <List label="Summary">
        <ListRow label="Page" detail={pageLine(pageName, dueDate)} />
        <ListRow label="Stages" detail={stagesLine(stages)} />
        <ListRow label="Parents" detail={you} />
      </List>
      <CopyLink
        label="Shared link"
        url={joinLink(secret)}
        hint="Each person opens it and types their email. Then they type the code from the email and their name."
        hintPlace="bottom"
        onCopied={copied}
      />
      <Button variant="neutral" size="sm" onClick={goHome}>
        Go to admin home
      </Button>
    </Page>
  )
}
