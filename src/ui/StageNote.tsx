import { Panel } from './Panel'

type StageNoteProps = {
  by: string
  text: string
}

/** The newest short note from a parent, with its line breaks: from a stage move, or an update. */
export function StageNote({ by, text }: StageNoteProps) {
  return (
    <Panel size="sm" gap="sm">
      <p className="text-base font-heading">Note from {by}</p>
      <p className="text-xl wrap-break-word whitespace-pre-line">“{text}”</p>
    </Panel>
  )
}
