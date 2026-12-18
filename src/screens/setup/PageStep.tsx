import { useState, type FormEvent } from 'react'
import { Button, ErrorBox, Field, Page, Panel, Stack, StepBar } from '@/ui'

type PageStepProps = {
  /** The first parent's name from the email step. */
  you: string
  name: string
  dueDate: string
  total: number
  pending: boolean
  error: string | null
  onNext: (name: string, dueDate: string) => void
}

/** Setup step 1: the page name and the due date. */
export function PageStep({ you, name, dueDate, total, pending, error, onNext }: PageStepProps) {
  const [typedName, setTypedName] = useState(name)
  const [typedDue, setTypedDue] = useState(dueDate)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onNext(typedName.trim(), typedDue)
  }
  return (
    <Page
      top={<StepBar step={1} total={total} />}
      title="Welcome!"
      subtitle={`Hi ${you}. You are the first parent. You set this up once. It takes a few minutes.`}
    >
      <form onSubmit={submit}>
        <Stack>
          <Panel>
            <Field label="Page name" type="text" autoComplete="off" value={typedName} onChange={setTypedName} hint="Guests see this name at the top. A nickname is fine." required />
            <Field label="Due date (optional)" type="date" autoComplete="off" value={typedDue} onChange={setTypedDue} />
          </Panel>
          {error !== null && <ErrorBox text={error} />}
          <Button type="submit" pending={pending}>
            Next
          </Button>
        </Stack>
      </form>
    </Page>
  )
}
