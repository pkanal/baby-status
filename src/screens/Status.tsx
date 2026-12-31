import { lazy, Suspense, useEffect } from 'react'
import { adminMenu, routes } from '@/app/routes'
import { canMoveStage, moveTarget } from '@/features/moveStage'
import { useStatus } from '@/features/useStatus'
import { AdminNav, Callout, ErrorBox, Loading, Notice, notify, Page, StageCard, StageList, StageNote, TextLink } from '@/ui'
import { NotesBlock } from './shared/NotesBlock'

// Guests never download the note field, the confirms or the dialog code. This keeps the main
// chunk in its budget (F46).
const ParentView = lazy(() => import('./shared/ParentView').then((m) => ({ default: m.ParentView })))
// Only a page with a photo loads the photo code. If that fails, the page shows no photo and stays up.
const BirthPhoto = lazy(() => import('./shared/BirthPhoto').then((m) => ({ default: m.BirthPhoto }), () => ({ default: () => null })))
// The same for the name, the weight, the arrival and the signs.
const BabyFacts = lazy(() => import('./shared/BabyFacts').then((m) => ({ default: m.BabyFacts }), () => ({ default: () => null })))
// The alerts panel is at the end of the page, so the news never waits for it (F46).
const AlertsPanel = lazy(() => import('./shared/AlertsPanel').then((m) => ({ default: m.AlertsPanel }), () => ({ default: () => null })))

/**
 * #/ the stage, the newest notes and the phone alerts for every member. Parents also get the note field and the "Next
 * stage", "Post update" and "Back" buttons. After close, everyone sees the last status with "This page is
 * closed". On a new copy with no parent yet, it sends people to setup.
 */
export function Status() {
  const { data, loading, error, removed, toSetup, signedOut, update, newest, updated, now, reload, retry, ...moves } = useStatus()

  useEffect(() => {
    if (toSetup) window.location.hash = routes.setup.href
    else if (signedOut) window.location.replace(routes.signin.href)
  }, [toSetup, signedOut])

  useEffect(() => {
    if (update !== null) notify('New update!', 'info', update.text)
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

  // After close, a parent sees what everyone sees: no admin menu, no panels and no buttons.
  const parent = canMoveStage(data.role) && !data.closed
  // At the last stage, everyone sees the celebrate card, with the name once a parent saved it.
  const babyName = data.details?.name ?? null
  const last = moveTarget(data.stages, data.current, 'next') === undefined
  const celebrate = last ? { emoji: '🎉', line: babyName === null ? undefined : `Meet ${babyName}!` } : undefined
  // Before the last stage, a parent sees no note of their own move, only an update.
  const note = !parent || last || newest?.kind === 'update' ? newest : null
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
      {data.closed && <Callout title="This page is closed" />}
      {last && data.photo !== null && (
        <Suspense fallback={null}>
          <BirthPhoto {...data.photo} checked={now} />
        </Suspense>
      )}
      {last && data.details !== null && (
        <Suspense fallback={null}>
          <BabyFacts details={data.details} name={babyName ?? data.pageName} />
        </Suspense>
      )}
      {note !== null && <StageNote by={note.by} text={note.text} />}
      <StageList stages={data.stages} current={data.current} />
      {parent && (
        <Suspense fallback={null}>
          <ParentView data={data} reload={reload} {...moves} />
        </Suspense>
      )}
      <NotesBlock
        notes={data.notes}
        count={data.noteCount}
        you={data.you}
        parentView={parent}
        closed={data.closed}
        now={now}
        reload={reload}
      />
      {!data.closed && (
        <Suspense fallback={null}>
          <AlertsPanel reload={reload} />
        </Suspense>
      )}
      <TextLink href={routes.install.href}>Add to home screen</TextLink>
    </Page>
  )
}
