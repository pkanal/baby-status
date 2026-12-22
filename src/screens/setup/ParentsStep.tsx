import { useState, type FormEvent } from 'react'
import { useAddParent } from '@/features/useAddParent'
import { Button, Emoji, ErrorBox, Field, List, ListRow, Page, Panel, Stack, StepBar, Tag, Text } from '@/ui'

type ParentsStepProps = {
  /** The emails added so far, in order. */
  parents: string[]
  total: number
  /** The finish_setup call: its pending flag and its error. */
  pending: boolean
  error: string | null
  onAdded: (email: string) => void
  onFinish: () => void
}

/** Setup step 3: add other parents by email, then finish setup. */
export function ParentsStep({ parents, total, pending, error, onAdded, onFinish }: ParentsStepProps) {
  const adding = useAddParent()
  const [email, setEmail] = useState('')
  const add = (e: FormEvent) => {
    e.preventDefault()
    adding.add(email, (stored) => {
      onAdded(stored)
      setEmail('')
    })
  }
  return (
    <Page
      top={<StepBar step={3} total={total} />}
      title="Add other parents"
      subtitle="Type an email for each parent. When they sign in, they become a parent right away. They type their own name."
    >
      <form onSubmit={add}>
        <Panel size="sm">
          <Field label="Email" type="email" autoComplete="off" value={email} onChange={setEmail} required />
          {adding.error !== null && <ErrorBox text={adding.error} />}
          <Button type="submit" width="fit" size="sm" pending={adding.pending}>
            <Emoji>➕</Emoji> Add
          </Button>
        </Panel>
      </form>
      {parents.length > 0 && (
        <List label="Added">
          {parents.map((added) => (
            <ListRow key={added} label="Not joined yet" tag={<Tag>Parent</Tag>} detail={added} />
          ))}
        </List>
      )}
      <Text>Guests do not need to be added. They join with the shared link. You can skip this step and add people later.</Text>
      <Stack gap="sm">
        {error !== null && <ErrorBox text={error} />}
        <Button onClick={onFinish} pending={pending} disabled={adding.pending}>
          Finish
        </Button>
      </Stack>
    </Page>
  )
}
