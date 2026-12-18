import { useEffect } from 'react'
import { routes } from '@/app/routes'
import { useSetupOpen } from '@/features/useSetupOpen'
import { ErrorBox, Heading, Loading, Page, Text } from '@/ui'

/**
 * #/ placeholder: shows that the page reaches the database. While no one has set up the page,
 * it sends people to setup. The status page issue replaces it and keeps that rule.
 */
export function Connected() {
  const { data, loading, error, retry } = useSetupOpen()

  useEffect(() => {
    if (data === true) window.location.hash = routes.setup.href
  }, [data])

  return (
    <Page title="Baby status">
      {(loading || data === true) && <Loading label="Checking the connection" rows={1} />}
      {error !== null && <ErrorBox text={error} onRetry={retry} />}
      {data === false && (
        <>
          <Heading level="display">connected</Heading>
          <Text variant="lead">This page can reach its database.</Text>
        </>
      )}
    </Page>
  )
}
