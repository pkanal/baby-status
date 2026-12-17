import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const box = cva(
  'flex size-8 shrink-0 items-center justify-center rounded-base border-2 border-border text-base font-heading',
  {
    variants: { variant: { main: 'bg-main text-main-foreground', plain: 'bg-secondary-background' } },
    defaultVariants: { variant: 'main' },
  },
)

type NumberBoxProps = {
  /** `main` is a done or current step. `plain` is a step still to come. */
  variant?: 'main' | 'plain'
  /** A number, or an `<Emoji>` with a text label. */
  children: ReactNode
}

/** The small square with a step number, for StageList and NumberedSteps. Not for screens. */
export function NumberBox({ variant, children }: NumberBoxProps) {
  return <span className={box({ variant })}>{children}</span>
}
