import type { ReactNode } from 'react'
import { NumberBox } from './NumberBox'

type NumberedStepsProps = {
  steps: ReactNode[]
  /** `boxes` has big text and a box for each number. `plain` is a list at the size of the text, inside other text. */
  variant?: 'boxes' | 'plain'
}

/** Numbered how-to steps. */
export function NumberedSteps({ steps, variant = 'boxes' }: NumberedStepsProps) {
  if (variant === 'plain') {
    return (
      <ol className="flex list-decimal flex-col gap-1 pl-8 text-base">
        {steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
    )
  }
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
