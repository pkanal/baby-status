import type { ReactNode } from 'react'
import { noteTime } from '@/features/noteTime'
import { List, ListRow, Tag, Text } from '@/ui'

type ListedNote = { id: number; by: string; body: string; createdAt: string; kind: string; hidden?: boolean }

type NoteListProps<N extends ListedNote> = {
  label: string
  /** Newest first. */
  notes: N[]
  /** The time of the last load, in ms, for "1 hour ago". */
  now: number
  /** A `Button` for each note, for example "Hide". */
  renderAction?: (note: N) => ReactNode
}

/**
 * Notes with their writer and time, the same on the status page and in the full log. A parent update
 * has a "Parent" tag. A hidden note, which only admins get, has a "Hidden" tag.
 */
export function NoteList<N extends ListedNote>({ label, notes, now, renderAction }: NoteListProps<N>) {
  return (
    <List label={label}>
      {notes.map((note) => (
        <ListRow
          key={note.id}
          variant={note.hidden === true ? 'mutedNote' : 'note'}
          label={note.by}
          tag={
            <>
              {note.kind === 'update' && <Tag>Parent</Tag>}
              {note.hidden === true && <Tag variant="strong">Hidden</Tag>}
            </>
          }
          detail={note.body}
          action={<Text variant="small">{noteTime(note.createdAt, now)}</Text>}
          detailAction={renderAction?.(note)}
        />
      ))}
    </List>
  )
}
