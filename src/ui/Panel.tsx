import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

const content = cva('flex flex-col', {
  variants: {
    size: { md: '', sm: '', tile: 'px-2' },
    gap: { sm: 'gap-2', md: 'gap-4' },
    align: { start: '', center: 'items-center text-center' },
  },
  defaultVariants: { gap: 'md', align: 'start' },
})

type PanelProps = {
  /** `sm` has 16 px padding, `md` 24 px. `tile` is `sm` with 8 px at the sides, for 3 cards in a row. */
  size?: 'md' | 'sm' | 'tile'
  /** The space between children: `sm` 8 px, `md` 16 px. */
  gap?: 'sm' | 'md'
  align?: 'start' | 'center'
  children: ReactNode
}

/** The one card: a column of content on the card background. The other card parts are built on it. */
export function Panel({ size = 'md', gap, align, children }: PanelProps) {
  return (
    <Card className="bg-secondary-background" size={size === 'md' ? 'default' : 'sm'}>
      <CardContent className={content({ size, gap, align })}>{children}</CardContent>
    </Card>
  )
}
