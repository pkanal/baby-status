import { useEffect, useRef } from 'react'
import { adminMenu, routes } from '@/app/routes'
import { hideButton } from '@/features/adminNotes'
import { useAdminNotes } from '@/features/useAdminNotes'
import { AdminNav, Button, Empty, ErrorBox, Loading, notify, Page, Stack, Tabs, TextLink } from '@/ui'
import { NoteList } from './NoteList'

type Hook = typeof useAdminNotes

type AdminNotesProps = {
  /** The first page of "All", which NotesLog loaded. */
  first: Parameters<Hook>[0]
  pageName: string
  you: string
  /** True for a parent. A helper has no other admin screen in v1, so they get "Back to the status". */
  menu: boolean
}

/**
 * The notes screen for parents and helpers: every note with "Hide" or "Show again", and a tab with
 * only the hidden ones. NotesLog loads it with lazy(), so guests never download it or `Tabs` (F46).
 */
export function AdminNotes({ first, pageName, you, menu }: AdminNotesProps) {
  const { tab, tabs, page, moreText, loadedAt, loading, error, home, changing, focus, setTab, more, toggle } = useAdminNotes(first)
  const buttons = useRef(new Map<number, HTMLButtonElement>())

  useEffect(() => {
    if (home) window.location.replace(routes.home.href)
  }, [home])

  // A button loses the focus while it waits, or when its note leaves the list. Focus that the
  // person moved to another control stays there.
  useEffect(() => {
    if (focus?.id == null || document.activeElement !== document.body) return
    buttons.current.get(focus.id)?.focus()
  }, [focus])

  const keep = (id: number) => (button: HTMLButtonElement | null) => {
    if (button === null) buttons.current.delete(id)
    else buttons.current.set(id, button)
  }

  const change = (note: Parameters<typeof toggle>[0]) => {
    void toggle(note).then((failed) => {
      if (failed !== null) notify(note.hidden ? 'Could not show the note' : 'Could not hide the note', 'error', failed)
    })
  }

  const top = menu ? (
    <AdminNav pageName={pageName} you={you} items={adminMenu} active={routes.notes.href} />
  ) : (
    <TextLink href={routes.home.href}>‹ Back to the status</TextLink>
  )

  return (
    <Page top={top} title="Notes" subtitle="Guests do not see hidden notes.">
      <Stack>
        <Tabs label="Show" items={tabs} value={tab} onChange={setTab} />
        {page === null && loading && <Loading label="Loading the notes" rows={6} />}
        {page !== null && page.notes.length > 0 && (
          <NoteList
            label={tab === 'hidden' ? 'Hidden notes' : 'All notes'}
            notes={page.notes}
            now={loadedAt}
            renderAction={(note) => {
              const { text, name } = hideButton(note)
              return (
                <Button ref={keep(note.id)} variant="neutral" size="sm" width="fit" name={name} pending={changing.includes(note.id)} onClick={() => change(note)}>
                  {text}
                </Button>
              )
            }}
          />
        )}
        {page !== null && page.notes.length === 0 && moreText === null && (
          <Empty text={tab === 'hidden' ? 'No hidden notes.' : 'No notes yet.'} />
        )}
        {error !== null && <ErrorBox text={error} onRetry={page === null ? more : undefined} />}
        {moreText !== null && (
          <Button variant="neutral" pending={loading} onClick={more}>
            {moreText}
          </Button>
        )}
      </Stack>
    </Page>
  )
}
