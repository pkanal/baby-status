import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

type PanelProps = {
  size?: 'md' | 'sm'
  children: ReactNode
}

/** A card that holds a form or a group. Its content is a column with a 16 px gap. */
export function Panel({ size = 'md', children }: PanelProps) {
  return (
    <Card className="bg-secondary-background" size={size === 'sm' ? 'sm' : 'default'}>
      <CardContent className="flex flex-col gap-4">{children}</CardContent>
    </Card>
  )
}
