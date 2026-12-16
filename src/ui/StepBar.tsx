import { Progress } from '@/components/ui/progress'

type StepBarProps = {
  step: number
  total: number
}

/** "Setup step 2 of 4" and a progress bar. */
export function StepBar({ step, total }: StepBarProps) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-base font-heading">
        Setup step {step} of {total}
      </span>
      <Progress value={total === 0 ? 0 : (step / total) * 100} aria-label="Setup progress" />
    </div>
  )
}
