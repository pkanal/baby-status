import { noteTime } from '@/features/noteTime'
import { List, ListRow, Tag, Text } from '@/ui'

type NoteListProps = {
  label: string
  /** Newest first. */
  notes: { id: number; by: string; body: string; createdAt: string; kind: string }[]
  /** The time of the last load, in ms, for "1 hour ago". */
  now: number
}

/** Notes with their writer and time, and a "Parent" tag on a parent update, the same on the status page and in the full log. */
export function NoteList({ label, notes, now }: NoteListProps) {
  return (
    <List label={label}>
      {notes.map((note) => (
        <ListRow
          key={note.id}
          variant="note"
          label={note.by}
          tag={note.kind === 'update' ? <Tag>Parent</Tag> : undefined}
          detail={note.body}
          action={<Text variant="small">{noteTime(note.createdAt, now)}</Text>}
        />
      ))}
    </List>
  )
}
