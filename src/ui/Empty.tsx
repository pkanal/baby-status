import { Card, CardContent } from '@/components/ui/card'

type EmptyProps = {
  /** A bold first line. With a title, the text is smaller. */
  title?: string
  text: string
}

/** An empty state: one line, or a title and a line. */
export function Empty({ title, text }: EmptyProps) {
  return (
    <Card className="bg-secondary-background" size="sm" data-part="empty">
      <CardContent className="flex flex-col gap-1">
        {title !== undefined && <p className="text-lg font-heading">{title}</p>}
        <p className={title !== undefined ? 'text-base' : 'text-lg'}>{text}</p>
      </CardContent>
    </Card>
  )
}
