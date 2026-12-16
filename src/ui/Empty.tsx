import { Card, CardContent } from '@/components/ui/card'

type EmptyProps = {
  text: string
}

/** A one-line empty state. */
export function Empty({ text }: EmptyProps) {
  return (
    <Card className="bg-secondary-background" size="sm" data-part="empty">
      <CardContent>
        <p className="text-lg">{text}</p>
      </CardContent>
    </Card>
  )
}
