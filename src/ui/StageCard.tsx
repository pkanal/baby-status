import { cva } from 'class-variance-authority'
import { Card, CardContent } from '@/components/ui/card'
import { Emoji } from './Emoji'
import { Heading } from './Heading'
import { Tag } from './Tag'

const card = cva('', {
  variants: {
    look: { current: 'bg-secondary-background', celebrate: 'bg-celebrate text-celebrate-foreground' },
  },
})

const content = cva('flex flex-col gap-4', {
  variants: { look: { current: '', celebrate: 'items-center text-center' } },
})

const meta = cva('flex flex-wrap items-center gap-2', {
  variants: { look: { current: '', celebrate: 'justify-center' } },
})

type StageCardProps = {
  /** The page name, for the top line "{pageName} news". */
  pageName: string
  stage: string
  updated: string
  by?: string
  /** For the last stage: an emoji in place of the "news" line, and an optional line under the stage. */
  celebrate?: { emoji: string; line?: string }
}

/** The current stage, when it changed and who changed it. */
export function StageCard({ pageName, stage, updated, by, celebrate }: StageCardProps) {
  const look = celebrate === undefined ? 'current' : 'celebrate'
  return (
    <Card className={card({ look })} aria-live="polite">
      <CardContent className={content({ look })}>
        {celebrate === undefined ? (
          <p className="text-base">{pageName} news</p>
        ) : (
          <Emoji size="xl">{celebrate.emoji}</Emoji>
        )}
        <Heading level="display">{stage}</Heading>
        {celebrate?.line !== undefined && <p className="text-xl wrap-anywhere">{celebrate.line}</p>}
        <div className={meta({ look })}>
          <Tag>{updated}</Tag>
          {by !== undefined && <span className="text-base">by {by}</span>}
        </div>
      </CardContent>
    </Card>
  )
}
