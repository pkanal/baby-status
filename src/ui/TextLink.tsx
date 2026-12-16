import type { ReactNode } from 'react'

type TextLinkProps = {
  /** A route href from src/app/routes.ts. */
  href: string
  children: ReactNode
}

/** An underlined link, at least 44 px tall. */
export function TextLink({ href, children }: TextLinkProps) {
  return (
    <a
      href={href}
      className="inline-flex min-h-tap items-center text-base font-heading underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
    </a>
  )
}
