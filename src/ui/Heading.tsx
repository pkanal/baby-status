import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const heading = cva('font-display font-heading leading-tight wrap-break-word', {
  variants: {
    level: { page: 'text-3xl', section: 'text-2xl', sub: 'text-base', display: 'text-5xl' },
  },
})

type HeadingProps = {
  level: 'page' | 'section' | 'sub' | 'display'
  children: ReactNode
}

// The stage is the main heading of the status page, which has no page title, so display is an h1 too.
const tags = { page: 'h1', section: 'h2', sub: 'h3', display: 'h1' } as const

/** A heading. `sub` names a part of a section, at the size of the text. `display` is the big stage text. */
export function Heading({ level, children }: HeadingProps) {
  const Tag = tags[level]
  return <Tag className={heading({ level })}>{children}</Tag>
}
