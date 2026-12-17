import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

const big = cva('h-button w-full text-lg font-heading', {
  variants: {
    variant: { main: '', neutral: 'bg-secondary-background text-foreground' },
  },
  defaultVariants: { variant: 'main' },
})

type BigButtonProps = {
  children: ReactNode
  variant?: 'main' | 'neutral'
  type?: 'button' | 'submit'
  onClick?: () => void
  disabled?: boolean
  pending?: boolean
}

/** A full-width 56 px button. While `pending`, it is disabled. */
export function BigButton({ children, variant, type = 'button', onClick, disabled, pending }: BigButtonProps) {
  return (
    <Button
      variant="noShadow"
      data-part="big-button"
      type={type}
      onClick={onClick}
      disabled={disabled === true || pending === true}
      aria-busy={pending === true ? true : undefined}
      className={big({ variant })}
    >
      {children}
    </Button>
  )
}
