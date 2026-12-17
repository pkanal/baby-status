import { cn } from '@/lib/utils'
import { Emoji } from './Emoji'
import { NumberBox } from './NumberBox'
import { StepBar } from './StepBar'

type StageListProps = {
  stages: string[]
  /** The index of the current stage, from 0. */
  current: number
}

/** "Stage 2 of 4", a progress bar and the stage list with check marks. */
export function StageList({ stages, current }: StageListProps) {
  return (
    <section className="flex flex-col gap-3">
      <StepBar kind="stage" step={current + 1} total={stages.length} />
      <ol className="flex flex-col gap-2">
        {stages.map((label, i) => (
          <li key={label} className="flex items-center gap-3 text-lg">
            <NumberBox variant={i <= current ? 'main' : 'plain'}>
              {i < current ? (
                <>
                  <Emoji>✅</Emoji>
                  <span className="sr-only">Done</span>
                </>
              ) : (
                i + 1
              )}
            </NumberBox>
            <span className={cn(i === current && 'font-heading')}>{label}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
