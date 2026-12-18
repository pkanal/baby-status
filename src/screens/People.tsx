import { useEffect, useState } from 'react'
import { adminMenu, joinLink, routes } from '@/app/routes'
import { onlyYou, toCards } from '@/features/peopleList'
import { usePeople } from '@/features/usePeople'
import {
  AdminNav,
  Button,
  CopyLink,
  Emoji,
  Empty,
  ErrorBox,
  Heading,
  Loading,
  notify,
  Page,
  PersonCard,
  Row,
  Stack,
  Tag,
  Text,
} from '@/ui'
import { AddParentDialog } from './shared/AddParentDialog'

function copied(ok: boolean) {
  if (ok) notify('Link copied')
  else notify('Could not copy the link', 'error', 'Select the link and copy it by hand.')
}

/** #/people the admin menu, the shared link, "Add a parent" and the list of people. */
export function People() {
  const { data, loading, error, home, retry, reloadList } = usePeople()
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    if (home) window.location.replace(routes.home.href)
  }, [home])

  if (data === null) {
    return (
      <Page title="People">
        {loading || home ? <Loading label="Loading People" rows={2} /> : <ErrorBox text={error ?? ''} onRetry={retry} />}
      </Page>
    )
  }

  const reload = () => {
    reloadList().catch(() => notify('Could not load the list again', 'error', 'Reload the page to see the newest list.'))
  }

  return (
    <Page top={<AdminNav pageName={data.pageName} you={data.you} items={adminMenu} active={routes.people.href} />}>
      <CopyLink
        label="Shared link"
        url={joinLink(data.secret)}
        hint="One link for everyone. Each person signs in with their email."
        hintPlace="top"
        onCopied={copied}
      />
      <Row align="between">
        <Heading level="section">{`People (${data.people.length})`}</Heading>
        <Button width="fit" size="sm" onClick={() => setAdding(true)}>
          <Emoji>➕</Emoji> Add a parent
        </Button>
      </Row>
      <Text>Newest first.</Text>
      <Stack gap="md">
        {toCards(data.people, data.loadedAt).map((card) => (
          <PersonCard
            key={card.id}
            name={card.name}
            tags={
              <>
                {card.isNew && <Tag variant="strong">New</Tag>}
                <Tag>{card.role}</Tag>
              </>
            }
            email={card.email}
            joined={card.joined}
            actions={
              <Button width="fill" size="sm" variant="neutral">
                <Emoji>🗑️</Emoji> Remove
              </Button>
            }
          />
        ))}
        {onlyYou(data.people) && <Empty title="No guests yet" text="Copy the shared link and send it to your family." />}
      </Stack>
      <AddParentDialog open={adding} onClose={() => setAdding(false)} onAdded={reload} />
    </Page>
  )
}
