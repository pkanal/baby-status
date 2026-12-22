import { lazy, Suspense, useEffect } from 'react'
import { adminMenu, routes } from '@/app/routes'
import { canMoveStage, moveTarget } from '@/features/moveStage'
import { useStatus } from '@/features/useStatus'
import { AdminNav, ErrorBox, Loading, Notice, notify, Page, StageCard, StageList, StageNote } from '@/ui'

// Guests never download the note field, the confirms or the dialog code. This keeps the main
// chunk in its budget (F46).
const ParentView = lazy(() => import('./shared/ParentView').then((m) => ({ default: m.ParentView })))

/**
 * #/ the stage for every member. Parents also get the note field and the "Next
 * stage" and "Back" buttons. On a new copy with no parent yet, it sends people to setup.
 */
export function Status() {
  const { data, loading, error, removed, toSetup, signedOut, update, updated, arrived, retry, ...moves } = useStatus()

  useEffect(() => {
    if (toSetup) window.location.hash = routes.setup.href
    else if (signedOut) window.location.replace(routes.signin.href)
  }, [toSetup, signedOut])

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

  if (data === null && (loading || toSetup || signedOut)) {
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

  const parent = canMoveStage(data.role)
  // At the last stage, everyone sees the celebrate card with the arrival time.
  const last = moveTarget(data.stages, data.current, 'next') === undefined
  const celebrate = last ? { emoji: '🎉', line: arrived } : undefined
  const menu = parent ? <AdminNav pageName={data.pageName} you={data.you} items={adminMenu} active={routes.home.href} /> : undefined
  return (
    <Page top={menu}>
      {error !== null && (
        <ErrorBox title="Cannot reach the page" text="Showing the last status we saw. We will keep trying." />
      )}
      <StageCard
        pageName={data.pageName}
        stage={data.stage}
        updated={updated}
        by={parent && data.changedBy !== '' ? data.changedBy : undefined}
        celebrate={celebrate}
      />
      {(!parent || last) && data.note !== '' && <StageNote by={data.changedBy} text={data.note} />}
      <StageList stages={data.stages} current={data.current} />
      {parent && (
        <Suspense fallback={null}>
          <ParentView data={data} {...moves} />
        </Suspense>
      )}
    </Page>
  )
}
