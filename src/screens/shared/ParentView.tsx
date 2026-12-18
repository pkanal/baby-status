import { useEffect, useRef, useState } from 'react'
import { lastUpdated, moveTarget, type Move } from '@/features/moveStage'
import type { StageUpdate, useStatus } from '@/features/useStatus'
import { Button, ConfirmDialog, ErrorBox, notify, Panel, Text, TextAreaField } from '@/ui'

type ParentViewProps = {
  data: NonNullable<ReturnType<typeof useStatus>['data']>
  /** "20 min ago", for the "Last updated" line. */
  ago: string
  note: string
  setNote: (note: string) => void
  move: (which: Move) => void
  moving: boolean
  moveError: string | null
  moved: StageUpdate | null
}

/**
 * The parent view under the stage list: the note field, "Next stage" and "Back", each with a
 * confirm, and the "Last updated" line. Status loads it with lazy(), so guests never download it.
 */
export function ParentView({ data, ago, note, setNote, move, moving, moveError, moved }: ParentViewProps) {
  const [asking, setAsking] = useState<Move | null>(null)
  const next = moveTarget(data.stages, data.current, 'next')
  const back = moveTarget(data.stages, data.current, 'back')
  const nextButton = useRef<HTMLButtonElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  // The last move, so focus goes back to its button, or to the other one when an end hides it.
  const last = useRef<Move>('next')

  useEffect(() => {
    if (moved === null) return
    notify('Stage moved', 'success', `Everyone now sees: ${moved.stage}`)
    const [same, other] = last.current === 'next' ? [nextButton, backButton] : [backButton, nextButton]
    ;(same.current ?? other.current)?.focus()
  }, [moved])

  const confirm = (which: Move) => {
    last.current = which
    setAsking(null)
    move(which)
  }

  return (
    <>
      <Panel>
        {moveError !== null && <ErrorBox text={moveError} />}
        <TextAreaField
          label="Short note (optional)"
          value={note}
          onChange={setNote}
          placeholder="For example: All good, will update soon"
          maxLength={200}
          autoComplete="off"
        />
        {next !== undefined && (
          <Button ref={nextButton} variant="main" size="lg" pending={moving} onClick={() => setAsking('next')}>
            Next stage: {next}
          </Button>
        )}
        {back !== undefined && (
          <Button ref={backButton} variant="neutral" size="sm" pending={moving} onClick={() => setAsking('back')}>
            Back to: {back}
          </Button>
        )}
      </Panel>
      <Text>{lastUpdated(data.changedBy, ago)}</Text>
      <ConfirmDialog
        open={asking === 'next'}
        title={`Move to “${next ?? ''}”?`}
        text="Everyone on the page will see the new stage."
        confirmLabel="Yes, move it"
        onConfirm={() => confirm('next')}
        onCancel={() => setAsking(null)}
      />
      <ConfirmDialog
        open={asking === 'back'}
        title={`Go back to “${back ?? ''}”?`}
        text="Use this if you tapped Next by mistake. Everyone will see the change."
        confirmLabel="Yes, go back"
        onConfirm={() => confirm('back')}
        onCancel={() => setAsking(null)}
      />
    </>
  )
}
