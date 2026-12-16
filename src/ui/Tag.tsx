import type { ReactNode } from 'react'
import { Badge } from '@/components/ui/badge'

type TagProps = {
  variant?: 'default' | 'neutral'
  children: ReactNode
}

/** A small label: a role, "New", "Not joined yet". */
export function Tag({ variant = 'default', children }: TagProps) {
  return (
    <Badge variant={variant} className="px-3 py-1 text-sm">
      {children}
    </Badge>
  )
}
