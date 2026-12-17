import { Progress } from '@/components/ui/progress'

const words = {
  setup: { line: 'Setup step', bar: 'Setup progress' },
  stage: { line: 'Stage', bar: 'Stage progress' },
} as const

type StepBarProps = {
  /** From 1. */
  step: number
  total: number
  /** `setup` reads "Setup step 2 of 4". `stage` reads "Stage 2 of 4". */
  kind?: 'setup' | 'stage'
}

/** "Setup step 2 of 4" or "Stage 2 of 4", and a progress bar. */
export function StepBar({ step, total, kind = 'setup' }: StepBarProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-base font-heading">
        {words[kind].line} {step} of {total}
      </span>
      <Progress value={total === 0 ? 0 : (step / total) * 100} aria-label={words[kind].bar} />
    </div>
  )
}
