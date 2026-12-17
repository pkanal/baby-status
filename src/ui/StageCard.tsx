import { cva } from 'class-variance-authority'
import { Card, CardContent } from '@/components/ui/card'
import { Heading } from './Heading'
import { Tag } from './Tag'

const card = cva('', {
  variants: {
    variant: {
      current: 'bg-secondary-background',
      celebrate: 'bg-celebrate text-main-foreground',
    },
  },
  defaultVariants: { variant: 'current' },
})

type StageCardProps = {
  stage: string
  updated: string
  by?: string
  /** `celebrate` is for the last stage. */
  variant?: 'current' | 'celebrate'
}

/** The current stage, when it changed and who changed it. */
export function StageCard({ stage, updated, by, variant }: StageCardProps) {
  return (
    <Card className={card({ variant })} aria-live="polite">
      <CardContent className="flex flex-col gap-4">
        <Heading level="display">{stage}</Heading>
        <div className="flex flex-wrap items-center gap-2">
          <Tag>{updated}</Tag>
          {by !== undefined && <span className="text-base">by {by}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
