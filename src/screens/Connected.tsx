import { usePing } from '@/features/usePing'
import { ErrorBox, Heading, Loading, Page, Text } from '@/ui'

/** #/ placeholder: shows that the page reaches the database. The status page issue replaces it. */
export function Connected() {
  const { data, loading, error, retry } = usePing()
  return (
    <Page title="Baby status">
      {loading && <Loading label="Checking the connection" rows={1} />}
      {error !== null && <ErrorBox text={error} onRetry={retry} />}
      {data !== null && (
        <>
          <Heading level="display">connected</Heading>
          <Text variant="lead">This page can reach its database.</Text>
        </>
      )}
    </Page>
  )
}
