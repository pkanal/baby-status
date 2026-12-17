import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

const small = cva('h-tap px-4 text-base font-heading', {
  variants: {
    variant: { main: '', neutral: 'bg-secondary-background text-foreground' },
    fill: { fill: 'flex-1' },
  },
  defaultVariants: { variant: 'neutral' },
})

type SmallButtonProps = {
  children: ReactNode
  /** An emoji before the text. Screen readers skip it. */
  emoji?: string
  variant?: 'main' | 'neutral'
  /** `fill` grows the button to fill its row. */
  fill?: 'fill'
  type?: 'button' | 'submit'
  onClick?: () => void
  disabled?: boolean
}

/** A 44 px button as wide as its text, for an action inside a card or a row. */
export function SmallButton({ children, emoji, variant, fill, type = 'button', onClick, disabled }: SmallButtonProps) {
  return (
    <Button variant="noShadow" type={type} onClick={onClick} disabled={disabled} className={small({ variant, fill })}>
      {emoji !== undefined && <span aria-hidden="true">{emoji}</span>}
      {children}
    </Button>
  )
}
