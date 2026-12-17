import { Card, CardContent } from '@/components/ui/card'

type StageNoteProps = {
  by: string
  text: string
}

/** The short note that a parent adds when the stage moves. */
export function StageNote({ by, text }: StageNoteProps) {
  return (
    <Card className="bg-secondary-background" size="sm">
      <CardContent className="flex flex-col gap-2">
        <p className="text-base font-heading">Note from {by}</p>
        <p className="text-xl">“{text}”</p>
      </CardContent>
    </Card>
  )
}
