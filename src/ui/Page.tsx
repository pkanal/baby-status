import type { ReactNode } from 'react'
import { Heading } from './Heading'
import { Tag } from './Tag'
import { Text } from './Text'

type PageProps = {
  title: ReactNode
  subtitle?: ReactNode
  children?: ReactNode
}

// The Deploy workflow sets VITE_SITE=test for the test site (docs/deployment.md), so nobody mixes up the two sites.
const isTestSite = import.meta.env.VITE_SITE === 'test'

/** The page frame at phone width, with a title and an optional subtitle. */
export function Page({ title, subtitle, children }: PageProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-phone flex-col gap-5 px-4 py-6">
      <header className="flex flex-col gap-1">
        {isTestSite && (
          <span className="self-start">
            <Tag variant="neutral">Test site</Tag>
          </span>
        )}
        <Heading level="page">{title}</Heading>
        {subtitle !== undefined && <Text variant="lead">{subtitle}</Text>}
      </header>
      {children}
    </main>
  )
}
