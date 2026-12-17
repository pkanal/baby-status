import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

const big = cva('w-full font-heading', {
  variants: {
    variant: { main: '', neutral: 'bg-secondary-background text-foreground' },
    size: { sm: 'h-icon-button text-base', md: 'h-button text-lg', lg: 'h-16 text-xl' },
  },
  defaultVariants: { variant: 'main', size: 'md' },
})

type BigButtonProps = {
  children: ReactNode
  variant?: 'main' | 'neutral'
  /** `sm` is 48 px, `md` is 56 px, `lg` is 64 px tall. */
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit'
  onClick?: () => void
  disabled?: boolean
  pending?: boolean
}

/** A full-width button. While `pending`, it is disabled. */
export function BigButton({ children, variant, size, type = 'button', onClick, disabled, pending }: BigButtonProps) {
  return (
    <Button
      variant="noShadow"
      data-part="big-button"
      type={type}
      onClick={onClick}
      disabled={disabled === true || pending === true}
      aria-busy={pending === true ? true : undefined}
      className={big({ variant, size })}
    >
      {children}
    </Button>
  )
}
