import type { ReactNode } from 'react'
import { Heading } from './Heading'
import { Text } from './Text'

type PageProps = {
  title: ReactNode
  subtitle?: ReactNode
  children?: ReactNode
}

/** The page frame at phone width, with a title and an optional subtitle. */
export function Page({ title, subtitle, children }: PageProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-phone flex-col gap-5 px-4 py-6">
      <header className="flex flex-col gap-1">
        <Heading level="page">{title}</Heading>
        {subtitle !== undefined && <Text variant="lead">{subtitle}</Text>}
      </header>
      {children}
    </main>
  )
}
