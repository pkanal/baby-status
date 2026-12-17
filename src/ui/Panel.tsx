import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

const content = cva('flex flex-col', {
  variants: {
    gap: { sm: 'gap-2', md: 'gap-4' },
    align: { start: '', center: 'items-center text-center' },
  },
  defaultVariants: { gap: 'md', align: 'start' },
})

type PanelProps = {
  /** `sm` has 16 px padding, `md` 24 px. */
  size?: 'md' | 'sm'
  /** The space between children: `sm` 8 px, `md` 16 px. */
  gap?: 'sm' | 'md'
  align?: 'start' | 'center'
  children: ReactNode
}

/** The one card: a column of content on the card background. The other card parts are built on it. */
export function Panel({ size = 'md', gap, align, children }: PanelProps) {
  return (
    <Card className="bg-secondary-background" size={size === 'sm' ? 'sm' : 'default'}>
      <CardContent className={content({ gap, align })}>{children}</CardContent>
    </Card>
  )
}
