import { useState, type FormEvent, type Ref } from 'react'
import { Button } from './Button'
import { ErrorBox } from './ErrorBox'
import { Panel } from './Panel'
import { sendNote, type NoteProblem } from './sendNote'
import { TextAreaField } from './TextAreaField'

type NoteFormProps = {
  /** The text box, for example to put focus back on it after a post. */
  ref?: Ref<HTMLTextAreaElement>
  value: string
  onChange: (value: string) => void
  /** Runs only for a note that is not blank and not over `max`. */
  onSubmit: () => void
  /** While `pending`, the button is disabled (F30). */
  pending: boolean
  /** An error from the last send, for example "You posted 10 notes this hour. Try again later." */
  error?: string
  /** Who can see the note, and the name it shows. */
  hint: string
  placeholder?: string
  /** The most characters a note can have. The counter shows it. */
  max: number
}

/** The card for a new note: the text box, a counter, an error and "Post note". */
export function NoteForm({ ref, value, onChange, onSubmit, pending, error, hint, placeholder, max }: NoteFormProps) {
  const [problem, setProblem] = useState<NoteProblem | null>(null)
  const submit = (e: FormEvent) => {
    e.preventDefault()
    setProblem(sendNote({ value, max, pending, onSubmit }))
  }
  const typed = (next: string) => {
    setProblem(null)
    onChange(next)
  }
  return (
    <form onSubmit={submit}>
      <Panel>
        <TextAreaField
          ref={ref}
          label="Write a note"
          hint={hint}
          value={value}
          onChange={typed}
          placeholder={placeholder}
          autoComplete="off"
          max={max}
          invalid={problem !== null || error !== undefined}
        />
        {problem === 'blank' && <ErrorBox text="Please write something first." />}
        {problem === 'too-long' && <ErrorBox text={`Your note is too long. Please keep it under ${max} characters.`} />}
        {problem === null && error !== undefined && <ErrorBox text={error} />}
        <Button type="submit" pending={pending}>
          Post note
        </Button>
      </Panel>
    </form>
  )
}
