import { cva } from 'class-variance-authority'
import type { ReactNode, Ref } from 'react'
import { Emoji } from './Emoji'

const look = cva('min-h-tap items-center text-base font-heading focus-visible:outline-2 focus-visible:outline-ring', {
  variants: {
    variant: {
      text: 'inline-flex underline underline-offset-4',
      row: 'flex w-full justify-between gap-3 rounded-base border-2 border-border bg-secondary-background px-4 py-3',
    },
  },
  defaultVariants: { variant: 'text' },
})

type TextLinkProps =
  | {
      /** A route href from src/app/routes.ts. */
      href: string
      onClick?: never
      pending?: never
      ref?: never
      /** `row` is a box as wide as its container, with a › at the end, for the way to a longer list. */
      variant?: 'text' | 'row'
      children: ReactNode
    }
  | {
      /** A step change inside one route, for example "Wrong email? Go back". Or a small action, for example "Turn off alerts". */
      onClick: () => void
      /** While `pending`, the button is disabled. */
      pending?: boolean
      /** For a screen that moves focus to the button. */
      ref?: Ref<HTMLButtonElement>
      href?: never
      variant?: never
      children: ReactNode
    }

/** A link, at least 44 px tall: underlined text, or a boxed row. With `onClick`, it is a button with the same look. */
export function TextLink({ href, onClick, pending, ref, variant, children }: TextLinkProps) {
  if (onClick !== undefined) {
    return (
      <button
        ref={ref}
        type="button"
        onClick={onClick}
        disabled={pending === true}
        aria-busy={pending === true ? true : undefined}
        className={`${look()} cursor-pointer text-left disabled:opacity-50`}
      >
        {children}
      </button>
    )
  }
  return (
    <a href={href} className={look({ variant })}>
      {children}
      {variant === 'row' && <Emoji>›</Emoji>}
    </a>
  )
}
