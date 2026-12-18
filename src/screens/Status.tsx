import { useEffect } from 'react'
import { routes } from '@/app/routes'
import { useStatus } from '@/features/useStatus'
import { ErrorBox, Loading, Notice, notify, Page, StageCard, StageList, StageNote } from '@/ui'

/**
 * #/ the stage for every member. A parent sees the same view until "Move the stage" adds the
 * parent view. On a new copy with no parent yet, it sends people to setup.
 */
export function Status() {
  const { data, loading, error, removed, toSetup, update, updated, retry } = useStatus()

  useEffect(() => {
    if (toSetup) window.location.hash = routes.setup.href
  }, [toSetup])

  useEffect(() => {
    if (update !== null) notify('New update!', 'info', `The stage is now: ${update.stage}`)
  }, [update])

  if (removed) {
    return (
      <Page variant="center">
        <Notice
          emoji="🚪"
          title="You no longer have access"
          text="An admin removed you from this page."
          note="If you think this is a mistake, ask the parents."
        />
      </Page>
    )
  }

  if (data === null && (loading || toSetup)) {
    return (
      <Page>
        <Loading variant="status" label="Loading the latest news" />
      </Page>
    )
  }

  if (data === null) {
    return (
      <Page title="Cannot reach the page">
        <ErrorBox text={error ?? ''} onRetry={retry} />
      </Page>
    )
  }

  return (
    <Page>
      {error !== null && (
        <ErrorBox title="Cannot reach the page" text="Showing the last status we saw. We will keep trying." />
      )}
      <StageCard pageName={data.pageName} stage={data.stage} updated={updated} />
      {data.note !== '' && <StageNote by={data.changedBy} text={data.note} />}
      <StageList stages={data.stages} current={data.current} />
    </Page>
  )
}
