import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const text = cva('', {
  variants: { variant: { body: 'text-base', lead: 'text-lg', small: 'text-sm' } },
  defaultVariants: { variant: 'body' },
})

type TextProps = {
  variant?: 'body' | 'lead' | 'small'
  children: ReactNode
}

/** A paragraph of text. */
export function Text({ variant, children }: TextProps) {
  return <p className={text({ variant })}>{children}</p>
}
