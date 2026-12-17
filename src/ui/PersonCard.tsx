import type { ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'

type PersonCardProps = {
  name: string
  /** `Tag`s, for example the role and "New". */
  tags?: ReactNode
  email: string
  /** When the person joined, for example "Joined 2 days ago". */
  joined: string
  /** `Button`s with `width="fit"` or `"fill"`, in a row. */
  actions?: ReactNode
  /** Why an action is off, for example for the last parent. */
  reason?: string
}

/** One person on the People screen: name, tags, email, join time, actions and a reason. */
export function PersonCard({ name, tags, email, joined, actions, reason }: PersonCardProps) {
  return (
    <Card className="bg-secondary-background" size="sm">
      <CardContent className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-lg font-heading">{name}</span>
          {tags !== undefined && <span className="flex flex-wrap gap-1">{tags}</span>}
        </div>
        <div className="flex flex-col">
          <span className="text-base break-all">{email}</span>
          <span className="text-sm">{joined}</span>
        </div>
        {actions !== undefined && <div className="flex flex-wrap gap-2">{actions}</div>}
        {reason !== undefined && <p className="text-base">{reason}</p>}
      </CardContent>
    </Card>
  )
}
