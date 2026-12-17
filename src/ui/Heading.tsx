import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'

const heading = cva('font-display font-heading leading-tight', {
  variants: {
    level: { page: 'text-3xl', section: 'text-2xl', display: 'text-5xl' },
  },
})

type HeadingProps = {
  level: 'page' | 'section' | 'display'
  children: ReactNode
}

const tags = { page: 'h1', section: 'h2', display: 'p' } as const

/** A heading. `display` is the big stage text. */
export function Heading({ level, children }: HeadingProps) {
  const Tag = tags[level]
  return <Tag className={heading({ level })}>{children}</Tag>
}
