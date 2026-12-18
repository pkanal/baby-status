import { useState, type FormEvent } from 'react'
import { stageName, type StageItem } from '@/features/stageList'
import { Button, Emoji, ErrorBox, Field, Page, Panel, Row, Stack, StepBar } from '@/ui'

type StagesStepProps = {
  stages: StageItem[]
  total: number
  /** False while only 2 stages are left. */
  canRemove: boolean
  pending: boolean
  error: string | null
  onRename: (index: number, label: string) => void
  onMove: (index: number, by: -1 | 1) => void
  onRemove: (index: number) => void
  onAdd: (label: string) => void
  onNext: () => void
  onBack: () => void
}

/** Setup step 2: rename, reorder, add and remove the stages. */
export function StagesStep({ stages, total, canRemove, pending, error, onRename, onMove, onRemove, onAdd, onNext, onBack }: StagesStepProps) {
  const [newLabel, setNewLabel] = useState('')
  const add = (e: FormEvent) => {
    e.preventDefault()
    onAdd(newLabel)
    setNewLabel('')
  }
  return (
    <Page top={<StepBar step={2} total={total} />} title="Stages" subtitle="Guests see these stages in order. We started you with a default list.">
      <Stack gap="sm">
        {stages.map((stage, i) => (
          <Panel key={stage.id} size="sm">
            <Field label={`Stage ${i + 1}`} type="text" autoComplete="off" value={stage.label} onChange={(label) => onRename(i, label)} />
            <Row align="between">
              <Row>
                <Button label={`Move ${stageName(stage.label, i)} up`} onClick={() => onMove(i, -1)} disabled={i === 0}>
                  <Emoji>⬆️</Emoji>
                </Button>
                <Button label={`Move ${stageName(stage.label, i)} down`} onClick={() => onMove(i, 1)} disabled={i === stages.length - 1}>
                  <Emoji>⬇️</Emoji>
                </Button>
              </Row>
              <Button width="fit" size="sm" variant="neutral" onClick={() => onRemove(i)} disabled={!canRemove}>
                <Emoji>🗑️</Emoji> Remove
              </Button>
            </Row>
          </Panel>
        ))}
        <form onSubmit={add}>
          <Panel size="sm">
            <Field label="New stage" type="text" autoComplete="off" value={newLabel} onChange={setNewLabel} placeholder="New stage name" />
            <Button type="submit" width="fit" size="sm">
              <Emoji>➕</Emoji> Add
            </Button>
          </Panel>
        </form>
      </Stack>
      <Stack gap="sm">
        {error !== null && <ErrorBox text={error} />}
        <Button onClick={onNext} pending={pending}>
          Next
        </Button>
        <Button variant="neutral" size="sm" onClick={onBack} disabled={pending}>
          Back
        </Button>
      </Stack>
    </Page>
  )
}
