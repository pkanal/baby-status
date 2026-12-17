import type { ReactNode } from 'react'

type NumberedStepsProps = {
  steps: ReactNode[]
}

/** Numbered how-to steps. */
export function NumberedSteps({ steps }: NumberedStepsProps) {
  return (
    <ol className="flex flex-col gap-3">
      {steps.map((step, i) => (
        <li key={i} className="flex items-start gap-3 text-lg">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-base border-2 border-border bg-main text-base font-heading text-main-foreground">
            {i + 1}
          </span>
          <span>{step}</span>
        </li>
      ))}
    </ol>
  )
}
