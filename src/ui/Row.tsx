import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const row = cva('flex flex-wrap items-center', {
  variants: {
    gap: { sm: 'gap-2', md: 'gap-4' },
    align: { start: 'justify-start', between: 'justify-between' },
  },
  defaultVariants: { gap: 'sm', align: 'start' },
})

type RowProps = {
  gap?: 'sm' | 'md'
  align?: 'start' | 'between'
  children: ReactNode
}

/** A side-by-side layout. It wraps on a narrow screen. */
export function Row({ gap, align, children }: RowProps) {
  return <div className={row({ gap, align })}>{children}</div>
}
