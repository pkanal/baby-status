import { Panel } from './Panel'

type EmptyProps = {
  /** A bold first line. With a title, the text is smaller. */
  title?: string
  text: string
}

/** An empty state: one line, or a title and a line. */
export function Empty({ title, text }: EmptyProps) {
  return (
    <div data-part="empty">
      <Panel size="sm" gap="sm">
        {title !== undefined && <p className="text-lg font-heading">{title}</p>}
        <p className={title !== undefined ? 'text-base' : 'text-lg'}>{text}</p>
      </Panel>
    </div>
  )
}
