import { useEffect, useRef } from 'react'
import { noteCountText, noteTime } from '@/features/noteTime'
import { useNotes } from '@/features/useNotes'
import { Empty, Heading, List, ListRow, NoteForm, notify, Row, Stack, Text } from '@/ui'

type NotesBlockProps = {
  /** The newest notes, newest first. */
  notes: { id: number; by: string; body: string; createdAt: string }[]
  /** How many notes the page has in all. */
  count: number
  /** The name that a new note shows. */
  you: string
  /** True for a person who gets `ParentView`. They read the notes here, and get no form. */
  parentView: boolean
  closed: boolean
  /** The time of the last refresh, in ms, for "1 hour ago". */
  now: number
  /** Loads the status again after a post. */
  reload: () => Promise<void>
}

/**
 * "Notes from everyone" on the status page: the newest 3 notes, then the form for a new one.
 * The parent view has its own text box, so it shows no form.
 * A closed page is read-only, so it shows a line in place of the form.
 */
export function NotesBlock({ notes, count, you, parentView, closed, now, reload }: NotesBlockProps) {
  const { text, setText, post, posting, error, posted } = useNotes(reload)
  const box = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    if (posted === 0) return
    notify('Note posted', 'success', 'Everyone can see it now.')
    box.current?.focus()
  }, [posted])

  return (
    <Stack>
      <Row align="between">
        <Heading level="section">Notes from everyone</Heading>
        {count > 0 && <Text>{noteCountText(count)}</Text>}
      </Row>
      {notes.length > 0 && (
        <List label="Newest notes">
          {notes.map((note) => (
            <ListRow
              key={note.id}
              variant="note"
              label={note.by}
              detail={note.body}
              action={<Text variant="small">{noteTime(note.createdAt, now)}</Text>}
            />
          ))}
        </List>
      )}
      {notes.length === 0 && !closed && <Empty text={parentView ? 'No notes yet.' : 'No notes yet. Be the first to write one!'} />}
      {closed && <Text>The page is closed, so nobody can post new notes.</Text>}
      {!closed && !parentView && (
        <NoteForm
          ref={box}
          value={text}
          onChange={setText}
          onSubmit={post}
          pending={posting}
          error={error ?? undefined}
          hint={`Everyone on the page can see it. It shows as from ${you}.`}
          placeholder="Say hi to the family"
          max={500}
        />
      )}
    </Stack>
  )
}
