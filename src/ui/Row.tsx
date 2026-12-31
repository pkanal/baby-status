import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const row = cva('', {
  variants: {
    gap: { sm: 'gap-2', md: 'gap-4' },
    align: {
      start: 'flex flex-wrap items-center justify-start',
      between: 'flex flex-wrap items-center justify-between',
      halves: 'grid grid-cols-2 items-start',
    },
  },
  defaultVariants: { gap: 'sm', align: 'start' },
})

type RowProps = {
  gap?: 'sm' | 'md'
  /** `halves` is 2 equal columns that never wrap, for 2 short fields. */
  align?: 'start' | 'between' | 'halves'
  children: ReactNode
}

/** A side-by-side layout. `start` and `between` wrap on a narrow screen. */
export function Row({ gap, align, children }: RowProps) {
  return <div className={row({ gap, align })}>{children}</div>
}
