import { joinLink, routes } from '@/app/routes'
import type { PlaceText } from '@/features/placeForm'
import { pageLine, placeLine, stagesLine } from '@/features/setupSummary'
import { Button, CopyLink, List, ListRow, notify, Page } from '@/ui'

type DoneStepProps = {
  pageName: string
  dueDate: string
  place: PlaceText
  stages: string[]
  /** The first parent's name, then each added parent's email. */
  parents: string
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
export function DoneStep({ pageName, dueDate, place, stages, parents, secret }: DoneStepProps) {
  const birthPlace = placeLine(place)
  return (
    <Page title="All set!">
      <List label="Summary">
        <ListRow label="Page" detail={pageLine(pageName, dueDate)} />
        {birthPlace !== '' && <ListRow label="Birth place" detail={birthPlace} />}
        <ListRow label="Stages" detail={stagesLine(stages)} />
        <ListRow label="Parents" detail={parents} />
      </List>
      <CopyLink label="Shared link" url={joinLink(secret)} onCopied={copied} />
      <Button variant="neutral" size="sm" onClick={goHome}>
        Go to admin home
      </Button>
    </Page>
  )
}
