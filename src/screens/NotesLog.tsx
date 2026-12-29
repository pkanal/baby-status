import { lazy, Suspense, useEffect } from 'react'
import { routes } from '@/app/routes'
import { loadMoreText, logSubtitle } from '@/features/notesLog'
import { useNotesLog } from '@/features/useNotesLog'
import { Button, Empty, ErrorBox, Loading, Page, Stack, TextLink } from '@/ui'
import { NoteList } from './shared/NoteList'

// Guests never download the admin view or its tabs (F46).
const AdminNotes = lazy(() => import('./shared/AdminNotes').then((m) => ({ default: m.AdminNotes })))

/** #/notes every note, newest first. "Load more" adds the next 50. Admins get `AdminNotes`, until the page closes. */
export function NotesLog() {
  const { data, loading, error, home, more } = useNotesLog()

  useEffect(() => {
    if (home) window.location.replace(routes.home.href)
  }, [home])

  const back = <TextLink href={routes.home.href}>‹ Back to the status</TextLink>

  if (data === null) {
    return (
      <Page top={back} title="All notes">
        {loading || home ? <Loading label="Loading the notes" rows={6} /> : <ErrorBox text={error ?? ''} onRetry={more} />}
      </Page>
    )
  }

  if (data.admin !== null) {
    const { counts, ...admin } = data.admin
    return (
      <Suspense fallback={<Page title="Notes"><Loading label="Loading the notes" rows={6} /></Page>}>
        <AdminNotes first={{ ...data, counts }} {...admin} />
      </Suspense>
    )
  }

  if (data.notes.length === 0) {
    return (
      <Page top={back} title="All notes">
        <Empty text="No notes yet." />
      </Page>
    )
  }

  const moreText = loadMoreText(data)
  return (
    <Page top={back} title="All notes" subtitle={logSubtitle(data)}>
      <Stack>
        <NoteList label="All notes" notes={data.notes} now={data.loadedAt} />
        {error !== null && <ErrorBox text={error} />}
        {moreText !== null && (
          <Button variant="neutral" pending={loading} onClick={more}>
            {moreText}
          </Button>
        )}
      </Stack>
    </Page>
  )
}
