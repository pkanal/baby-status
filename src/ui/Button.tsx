import { cva } from 'class-variance-authority'
import type { ReactNode, Ref } from 'react'
import { Button as BaseButton } from '@/components/ui/button'

const button = cva('font-heading', {
  variants: {
    variant: { main: '', neutral: 'bg-secondary-background text-foreground' },
    size: { sm: 'h-icon-button text-base', md: 'h-button text-lg', lg: 'h-16 text-xl' },
    width: { full: 'w-full', fit: 'px-4', fill: 'flex-1 px-4' },
    shape: { text: '', icon: 'size-icon-button px-0 text-lg' },
  },
  defaultVariants: { variant: 'main', size: 'md', width: 'full', shape: 'text' },
})

type Common = {
  variant?: 'main' | 'neutral'
  /** `sm` is 48 px, `md` is 56 px, `lg` is 64 px tall. */
  size?: 'sm' | 'md' | 'lg'
  type?: 'button' | 'submit'
  onClick?: () => void
  disabled?: boolean
  /** While `pending`, the button is disabled. */
  pending?: boolean
  /** For a screen that moves focus to the button, for example after a move hides the opener. */
  ref?: Ref<HTMLButtonElement>
  /** The ids of the text that explains the button, for example its hint and its error. */
  describedBy?: string
}

type ButtonProps = Common &
  (
    | {
        /** Text, with an optional `<Emoji>` before it. */
        children: ReactNode
        /** `full` fills its container (F35). `fit` is as wide as its text. `fill` grows to fill its row. */
        width?: 'full' | 'fit' | 'fill'
        label?: never
        /**
         * A longer name for screen readers, when many buttons share one text. It starts with the
         * text, for example "Remove Cousin Max" on a "Remove" button.
         */
        name?: string
      }
    | {
        /** An icon-only button: one `<Emoji>`. */
        children: ReactNode
        /** The button's name for screen readers, because it shows no text. */
        label: string
        width?: never
        name?: never
      }
  )

/** The one button part. Text, an emoji and text, or an icon only, in 3 sizes and 3 widths. */
export function Button({ children, variant, size, width, label, name, type = 'button', onClick, disabled, pending, ref, describedBy }: ButtonProps) {
  const shape = label === undefined ? 'text' : 'icon'
  const w = shape === 'icon' ? 'fit' : (width ?? 'full')
  return (
    <BaseButton
      ref={ref}
      variant="noShadow"
      data-part="button"
      data-width={w}
      type={type}
      onClick={onClick}
      disabled={disabled === true || pending === true}
      aria-busy={pending === true ? true : undefined}
      aria-label={label ?? name}
      aria-describedby={describedBy}
      className={button({ variant, size: shape === 'icon' ? 'sm' : size, width: w, shape })}
    >
      {children}
    </BaseButton>
  )
}
