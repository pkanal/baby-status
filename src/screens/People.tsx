import { useEffect, useState } from 'react'
import { adminMenu, joinLink, routes } from '@/app/routes'
import { useNewLink } from '@/features/useNewLink'
import { usePeople } from '@/features/usePeople'
import { AdminNav, Button, CopyLink, Emoji, ErrorBox, Heading, Loading, notify, Page, Row } from '@/ui'
import { AddParentDialog } from './shared/AddParentDialog'
import { NewLinkDialogs } from './shared/NewLinkDialogs'

function copied(ok: boolean) {
  if (ok) notify('Link copied')
  else notify('Could not copy the link', 'error', 'Select the link and copy it by hand.')
}

function newLinkFailed(text: string) {
  notify('Could not make a new link', 'error', text)
}

/** #/people the admin menu, the shared link and "Add a parent". Later issues add the list and remove. */
export function People() {
  const { data, loading, error, home, retry } = usePeople()
  const [adding, setAdding] = useState(false)
  const newLink = useNewLink(newLinkFailed)

  useEffect(() => {
    if (home) window.location.replace(routes.home.href)
  }, [home])

  if (data === null) {
    return (
      <Page title="People">
        {loading || home ? <Loading label="Loading People" rows={2} /> : <ErrorBox text={error ?? ''} onRetry={retry} />}
      </Page>
    )
  }

  return (
    <Page top={<AdminNav pageName={data.pageName} you={data.you} items={adminMenu} active={routes.people.href} />}>
      <CopyLink
        label="Shared link"
        url={joinLink(newLink.top(data.secret))}
        hint="One link for everyone. Each person signs in with their email."
        hintPlace="top"
        onCopied={copied}
        second={
          <Button variant="neutral" onClick={newLink.ask}>
            Make a new link
          </Button>
        }
      />
      <Row align="between">
        <Heading level="section">People</Heading>
        <Button width="fit" size="sm" onClick={() => setAdding(true)}>
          <Emoji>➕</Emoji> Add a parent
        </Button>
      </Row>
      <AddParentDialog open={adding} onClose={() => setAdding(false)} />
      <NewLinkDialogs newLink={newLink} onCopied={copied} />
    </Page>
  )
}
