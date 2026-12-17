import { cva } from 'class-variance-authority'
import type { ReactNode } from 'react'
import { Heading } from './Heading'
import { Text } from './Text'

const page = cva('mx-auto flex min-h-screen w-full max-w-phone flex-col gap-5 px-4 py-6', {
  variants: {
    variant: { phone: '', center: 'justify-center' },
  },
  defaultVariants: { variant: 'phone' },
})

type PageProps = {
  title?: ReactNode
  subtitle?: ReactNode
  /** Shows above the title, for example `AdminNav`. */
  top?: ReactNode
  /** `center` puts the content in the middle, top to bottom. */
  variant?: 'phone' | 'center'
  children?: ReactNode
}

/** The page frame at phone width, with an optional title, subtitle and top slot. */
export function Page({ title, subtitle, top, variant, children }: PageProps) {
  return (
    <main className={page({ variant })}>
      {top}
      {title !== undefined && (
        <header className="flex flex-col gap-1">
          <Heading level="page">{title}</Heading>
          {subtitle !== undefined && <Text variant="lead">{subtitle}</Text>}
        </header>
      )}
      {children}
    </main>
  )
}
