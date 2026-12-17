import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'

const tag = cva('px-3 py-1 text-sm', {
  variants: { variant: { default: '', neutral: '', strong: 'bg-foreground text-background' } },
  defaultVariants: { variant: 'default' },
})

type TagProps = {
  /** `strong` is for a mark that must stand out, for example "New". */
  variant?: 'default' | 'neutral' | 'strong'
  children: ReactNode
}

/** A small label: a role, "New", "Not joined yet". */
export function Tag({ variant = 'default', children }: TagProps) {
  return (
    <Badge variant={variant === 'neutral' ? 'neutral' : 'default'} className={tag({ variant })}>
      {children}
    </Badge>
  )
}
