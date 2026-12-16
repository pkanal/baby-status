import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Heading } from './Heading'
import { Text } from './Text'

type NoticeProps = {
  title: string
  text: string
  action?: ReactNode
}

/** A full-page message with a title, text and an optional action. */
export function Notice({ title, text, action }: NoticeProps) {
  return (
    <Card className="bg-secondary-background">
      <CardContent className="flex flex-col gap-4">
        <Heading level="section">{title}</Heading>
        <Text variant="lead">{text}</Text>
        {action}
      </CardContent>
    </Card>
  )
}
