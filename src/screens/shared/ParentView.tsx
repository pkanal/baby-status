import { useEffect, useRef, useState } from 'react'
import { lastUpdated, moveTarget, type Move } from '@/features/moveStage'
import type { StageUpdate, useStatus } from '@/features/useStatus'
import { Button, ConfirmDialog, ErrorBox, Heading, notify, Panel, Text, TextAreaField } from '@/ui'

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
  close: () => void
}

/**
 * The parent view under the stage list: the note field, "Next stage" and "Back", each with a
 * confirm, and the "Last updated" line. At the last stage, it has "Back" and "Close the page" in
 * place of the note field. Status loads it with lazy(), so guests never download it.
 */
export function ParentView({ data, ago, note, setNote, move, moving, moveError, moved, close }: ParentViewProps) {
  const [asking, setAsking] = useState<Move | 'close' | null>(null)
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

  const backAction = back !== undefined && (
    <Button ref={backButton} variant="neutral" size="sm" pending={moving} onClick={() => setAsking('back')}>
      Back to: {back}
    </Button>
  )

  return (
    <>
      {next === undefined ? (
        <>
          <Panel>
            {moveError !== null && <ErrorBox text={moveError} />}
            <Text variant="lead">This is the last stage. Guests see the news now.</Text>
            {backAction}
          </Panel>
          <Panel>
            <Heading level="section">Close the page</Heading>
            <Text>When the news is out, you can close the page. Nobody new can join after that.</Text>
            <Button variant="neutral" pending={moving} onClick={() => setAsking('close')}>
              Close the page
            </Button>
          </Panel>
        </>
      ) : (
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
          <Button ref={nextButton} variant="main" size="lg" pending={moving} onClick={() => setAsking('next')}>
            Next stage: {next}
          </Button>
          {backAction}
        </Panel>
      )}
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
      <ConfirmDialog
        open={asking === 'close'}
        title="Close the page?"
        text="Nobody new can join, and the stage stops here. Everyone keeps seeing “Baby is here!” with a note that the page is closed."
        confirmLabel="Yes, close the page"
        onConfirm={() => {
          setAsking(null)
          close()
        }}
        onCancel={() => setAsking(null)}
      />
    </>
  )
}
