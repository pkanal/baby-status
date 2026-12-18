import { useEffect } from 'react'
import { adminMenu, joinLink, routes } from '@/app/routes'
import { usePeople } from '@/features/usePeople'
import { AdminNav, CopyLink, ErrorBox, Heading, Loading, notify, Page } from '@/ui'

function copied(ok: boolean) {
  if (ok) notify('Link copied')
  else notify('Could not copy the link', 'error', 'Select the link and copy it by hand.')
}

/** #/people the admin menu and the shared link. Later issues add the list, add and remove. */
export function People() {
  const { data, loading, error, home, retry } = usePeople()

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
      <Heading level="section">People</Heading>
    </Page>
  )
}
