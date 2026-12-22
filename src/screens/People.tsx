import { useEffect, useState } from 'react'
import { adminMenu, joinLink, routes } from '@/app/routes'
import { onlyYou, removeTexts, toCards, type Card } from '@/features/peopleList'
import { usePeople } from '@/features/usePeople'
import {
  AdminNav,
  Button,
  ConfirmDialog,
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
import { NewLinkDialogs } from './shared/NewLinkDialogs'

function copied(ok: boolean) {
  if (ok) notify('Link copied')
  else notify('Could not copy the link', 'error', 'Select the link and copy it by hand.')
}

/** #/people the admin menu, the shared link, "Add a parent" and the list of people. */
export function People() {
  const { data, loading, error, home, retry, reloadList, remove, newLink } = usePeople()
  const [adding, setAdding] = useState(false)
  // The person in the remove confirm. It stays set while the confirm closes, so its text stays.
  const [removing, setRemoving] = useState<Card['person'] | null>(null)
  const [confirming, setConfirming] = useState(false)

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

  const confirmRemove = (person: Card['person']) => {
    setConfirming(false)
    const texts = removeTexts(person)
    void remove(person).then((failed) => {
      if (failed !== null) {
        notify(texts.failed, 'error', failed)
        return
      }
      notify(texts.removed, 'success', texts.removedText)
      // A parent who removes their own row has no access now. The status page says so.
      if (person.you) window.location.replace(routes.home.href)
    })
  }
  const confirm = removing === null ? null : removeTexts(removing)

  return (
    <Page top={<AdminNav pageName={data.pageName} you={data.you} items={adminMenu} active={routes.people.href} />}>
      <CopyLink
        label="Shared link"
        url={joinLink(newLink.top(data.secret))}
        hint="One link for everyone. Each person signs in with their email."
        hintPlace="top"
        onCopied={copied}
        second={
          <Button variant="neutral" onClick={newLink.ask}>
            Make a new link
          </Button>
        }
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
            key={card.person.id}
            name={card.name}
            tags={<Tag>{card.role}</Tag>}
            email={card.email}
            joined={card.joined}
            actions={
              <Button
                width="fill"
                size="sm"
                variant="neutral"
                name={card.removeName}
                disabled={card.locked} onClick={() => {
                  setRemoving(card.person)
                  setConfirming(true)
                }}>
                <Emoji>🗑️</Emoji> Remove
              </Button>
            }
            reason={card.locked ? 'This is the only parent. No one can remove them.' : undefined}
          />
        ))}
        {onlyYou(data.people) && <Empty title="No guests yet" text="Copy the shared link and send it to your family." />}
      </Stack>
      <ConfirmDialog
        open={confirming}
        title={confirm?.title ?? ''}
        text={confirm?.text ?? ''}
        confirmLabel="Remove"
        onConfirm={() => removing !== null && confirmRemove(removing)}
        onCancel={() => setConfirming(false)}
      />
      <AddParentDialog open={adding} onClose={() => setAdding(false)} onAdded={reload} />
      <NewLinkDialogs newLink={newLink} onCopied={copied} />
    </Page>
  )
}
