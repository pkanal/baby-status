import { useEffect, useState } from 'react'
import { adminMenu, joinLink, routes } from '@/app/routes'
import { usePeople } from '@/features/usePeople'
import { AdminNav, Button, CopyLink, Emoji, ErrorBox, Heading, Loading, notify, Page, Row } from '@/ui'
import { AddParentDialog } from './shared/AddParentDialog'

function copied(ok: boolean) {
  if (ok) notify('Link copied')
  else notify('Could not copy the link', 'error', 'Select the link and copy it by hand.')
}

/** #/people the admin menu, the shared link and "Add a parent". Later issues add the list and remove. */
export function People() {
  const { data, loading, error, home, retry } = usePeople()
  const [adding, setAdding] = useState(false)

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
        url={joinLink(data.secret)}
        hint="One link for everyone. Each person signs in with their email."
        hintPlace="top"
        onCopied={copied}
      />
      <Row align="between">
        <Heading level="section">People</Heading>
        <Button width="fit" size="sm" onClick={() => setAdding(true)}>
          <Emoji>➕</Emoji> Add a parent
        </Button>
      </Row>
      <AddParentDialog open={adding} onClose={() => setAdding(false)} />
    </Page>
  )
}
