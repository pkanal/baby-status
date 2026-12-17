import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Heading } from './Heading'
import { Text } from './Text'

type NoticeProps = {
  /** A big emoji above the title. Screen readers skip it. */
  emoji?: string
  title: string
  text: string
  /** A bold line under the text. It can hold a `TextLink`. */
  note?: ReactNode
  action?: ReactNode
}

/** A full-page message, centered, with an emoji, a title, text, a note and an action. */
export function Notice({ emoji, title, text, note, action }: NoticeProps) {
  return (
    <Card className="bg-secondary-background">
      <CardContent className="flex flex-col items-center gap-4 text-center">
        {emoji !== undefined && (
          <p className="text-6xl" aria-hidden="true">
            {emoji}
          </p>
        )}
        <Heading level="page">{title}</Heading>
        <Text variant="lead">{text}</Text>
        {note !== undefined && <div className="text-lg font-heading">{note}</div>}
        {action}
      </CardContent>
    </Card>
  )
}
