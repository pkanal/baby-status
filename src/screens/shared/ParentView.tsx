import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { routes } from '@/app/routes'
import { lastUpdated, moveTarget, type Move, type StageUpdate } from '@/features/moveStage'
import { usePostUpdate } from '@/features/usePostUpdate'
import { Button, ConfirmDialog, ErrorBox, Heading, notify, Panel, Text, TextAreaField } from '@/ui'

type ParentViewProps = {
  /** `current` counts from 0. */
  data: { stages: string[]; current: number; changedBy: string; photo: object | null }
  /** "20 min ago", for the "Last updated" line. */
  ago: string
  note: string
  setNote: Dispatch<SetStateAction<string>>
  move: (which: Move) => void
  moving: boolean
  moveError: string | null
  moved: StageUpdate | null
  close: () => void
  /** Loads the status again after an update. */
  reload: (own: boolean) => Promise<void>
}

/**
 * The parent view under the stage list: the note field, "Next stage" and "Back", each with a
 * confirm, "Post update" to send the note alone, and the "Last updated" line. At the last stage,
 * it has the way to the photo and "Close the page", and no "Next stage". Status loads it with lazy(), so guests never download it.
 */
export function ParentView({ data, ago, note, setNote, move, moving, moveError, moved, close, reload }: ParentViewProps) {
  const update = usePostUpdate({ text: note, setText: setNote, reload })
  const busy = moving || update.posting
  const [asking, setAsking] = useState<Move | 'close' | null>(null)
  const next = moveTarget(data.stages, data.current, 'next')
  const back = moveTarget(data.stages, data.current, 'back')
  const nextButton = useRef<HTMLButtonElement>(null)
  const backButton = useRef<HTMLButtonElement>(null)
  const updateButton = useRef<HTMLButtonElement>(null)
  // The last move, so focus goes back to its button, or to the other one when an end hides it.
  const last = useRef<Move>('next')

  useEffect(() => {
    if (moved === null) return
    notify('Stage moved', 'success', `Everyone now sees: ${moved.stage}`)
    const [same, other] = last.current === 'next' ? [nextButton, backButton] : [backButton, nextButton]
    ;(same.current ?? other.current)?.focus()
  }, [moved])

  useEffect(() => {
    if (update.posted === 0) return
    notify('Update posted', 'success', 'Everyone can see it now. The stage did not move.')
    updateButton.current?.focus()
  }, [update.posted])

  const confirm = (which: Move) => {
    last.current = which
    setAsking(null)
    update.clearError()
    move(which)
  }

  const backAction = back !== undefined && (
    <Button ref={backButton} variant="neutral" size="sm" pending={busy} onClick={() => setAsking('back')}>
      Back to: {back}
    </Button>
  )
  const photoText = data.photo === null ? 'Add a photo' : 'Change the photo'
  const noteField = (
    <>
      <TextAreaField
        label="Short note (optional)"
        hint={next === undefined ? 'Tap “Post update” to send it.' : 'Send it with a stage move, or tap “Post update” to send it alone.'}
        value={note}
        onChange={(text) => {
          update.clearError()
          setNote(text)
        }}
        placeholder="For example: All good, will update soon"
        maxLength={200}
        max={200}
        autoComplete="off"
        invalid={update.error !== null}
      />
      {update.error !== null && <ErrorBox text={update.error} />}
    </>
  )
  const updateAction = (
    <Button ref={updateButton} variant="neutral" size="sm" pending={busy} onClick={update.post}>
      Post update
    </Button>
  )

  return (
    <>
      {next === undefined ? (
        <>
          <Panel>
            <Heading level="section">{photoText}</Heading>
            <Text>Guests see it on the page after you save.</Text>
            <Button pending={busy} onClick={() => (window.location.hash = routes.details.href)}>
              {photoText}
            </Button>
          </Panel>
          <Panel>
            {moveError !== null && <ErrorBox text={moveError} />}
            <Text variant="lead">This is the last stage. Guests see the news now.</Text>
            {noteField}
            {updateAction}
            {backAction}
          </Panel>
          <Panel>
            <Heading level="section">Close the page</Heading>
            <Text>When the news is out, you can close the page. Nobody new can join after that.</Text>
            <Button variant="neutral" pending={busy} onClick={() => setAsking('close')}>
              Close the page
            </Button>
          </Panel>
        </>
      ) : (
        <Panel>
          {moveError !== null && <ErrorBox text={moveError} />}
          {noteField}
          <Button ref={nextButton} variant="main" size="lg" pending={busy} onClick={() => setAsking('next')}>
            Next stage: {next}
          </Button>
          {updateAction}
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
