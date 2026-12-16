import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const stack = cva('flex flex-col', {
  variants: { gap: { sm: 'gap-2', md: 'gap-4', lg: 'gap-6' } },
  defaultVariants: { gap: 'md' },
})

type StackProps = {
  gap?: 'sm' | 'md' | 'lg'
  children: ReactNode
}

/** A vertical layout. */
export function Stack({ gap, children }: StackProps) {
  return <div className={stack({ gap })}>{children}</div>
}
