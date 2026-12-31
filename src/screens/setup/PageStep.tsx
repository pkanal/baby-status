import { useState, type FormEvent } from 'react'
import type { PlaceErrors, PlaceText } from '@/features/placeForm'
import { Button, ErrorBox, Field, Page, Panel, PlaceField, Stack, StepBar } from '@/ui'

type PageStepProps = {
  name: string
  dueDate: string
  place: PlaceText
  placeErrors: PlaceErrors
  total: number
  pending: boolean
  error: string | null
  onPlaceChange: (before: PlaceText, after: PlaceText) => void
  onNext: (name: string, dueDate: string, place: PlaceText) => void
}

/** Setup step 1: the page name, the due date and the birth place. */
export function PageStep({ name, dueDate, place, placeErrors, total, pending, error, onPlaceChange, onNext }: PageStepProps) {
  const [typedName, setTypedName] = useState(name)
  const [typedDue, setTypedDue] = useState(dueDate)
  const [typedPlace, setTypedPlace] = useState(place)
  const changePlace = (next: PlaceText) => {
    onPlaceChange(typedPlace, next)
    setTypedPlace(next)
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    onNext(typedName.trim(), typedDue, typedPlace)
  }
  return (
    <Page top={<StepBar step={1} total={total} />} title="Welcome!">
      <form onSubmit={submit}>
        <Stack>
          <Panel>
            <Field label="Page name" type="text" autoComplete="off" value={typedName} onChange={setTypedName} required />
            <Field label="Due date (optional)" type="date" autoComplete="off" value={typedDue} onChange={setTypedDue} />
            <PlaceField legend="Birth place (optional)" mode="fields" value={typedPlace} onChange={changePlace} errors={placeErrors} />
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
