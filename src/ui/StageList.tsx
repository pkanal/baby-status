import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import { Emoji } from './Emoji'

type StageListProps = {
  stages: string[]
  /** The index of the current stage, from 0. */
  current: number
}

/** "Stage 2 of 4", a progress bar and the stage list with check marks. */
export function StageList({ stages, current }: StageListProps) {
  const total = stages.length
  return (
    <section className="flex flex-col gap-3">
      <span className="text-base font-heading">
        Stage {current + 1} of {total}
      </span>
      <Progress value={total === 0 ? 0 : ((current + 1) / total) * 100} aria-label="Stage progress" />
      <ol className="flex flex-col gap-2">
        {stages.map((label, i) => (
          <li key={label} className="flex items-center gap-3 text-lg">
            <span
              className={cn(
                'flex size-8 shrink-0 items-center justify-center rounded-base border-2 border-border text-base font-heading',
                i <= current ? 'bg-main text-main-foreground' : 'bg-secondary-background',
              )}
            >
              {i < current ? (
                <>
                  <Emoji>✅</Emoji>
                  <span className="sr-only">Done</span>
                </>
              ) : (
                i + 1
              )}
            </span>
            <span className={cn(i === current && 'font-heading')}>{label}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
