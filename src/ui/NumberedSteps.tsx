import type { ReactNode } from 'react'
import { NumberBox } from './NumberBox'

type NumberedStepsProps = {
  steps: ReactNode[]
}

/** Numbered how-to steps. */
export function NumberedSteps({ steps }: NumberedStepsProps) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3 text-lg">
          <NumberBox>{i + 1}</NumberBox>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  )
}
