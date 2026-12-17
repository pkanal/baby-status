import type { ReactNode } from 'react'

const look =
  'inline-flex min-h-tap items-center text-base font-heading underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring'

type TextLinkProps =
  | {
      /** A route href from src/app/routes.ts. */
      href: string
      onClick?: never
      children: ReactNode
    }
  | {
      /** A step change inside one route, for example "Wrong email? Go back". */
      onClick: () => void
      href?: never
      children: ReactNode
    }

/** An underlined link, at least 44 px tall. With `onClick`, it is a button with the same look. */
export function TextLink({ href, onClick, children }: TextLinkProps) {
  if (onClick !== undefined) {
    return (
      <button type="button" onClick={onClick} className={`${look} cursor-pointer text-left`}>
        {children}
      </button>
    )
  }
  return (
    <a href={href} className={look}>
      {children}
    </a>
  )
}
