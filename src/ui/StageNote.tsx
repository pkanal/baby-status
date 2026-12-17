import { Panel } from './Panel'

type StageNoteProps = {
  by: string
  text: string
}

/** The short note that a parent adds when the stage moves. */
export function StageNote({ by, text }: StageNoteProps) {
  return (
    <Panel size="sm" gap="sm">
      <p className="text-base font-heading">Note from {by}</p>
      <p className="text-xl">“{text}”</p>
    </Panel>
  )
}
