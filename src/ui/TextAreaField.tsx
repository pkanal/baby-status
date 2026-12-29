import { useId, type Ref } from 'react'
import { Textarea } from '@/components/ui/textarea'
import { FieldFrame } from './FieldFrame'
import { describedBy } from './fieldIds'

type TextAreaFieldProps = {
  /** The text box, for example to move focus to it. */
  ref?: Ref<HTMLTextAreaElement>
  label: string
  value: string
  onChange: (value: string) => void
  /** Shows above the text box. */
  hint?: string
  placeholder?: string
  /** For example "off", so the phone does not offer old text. */
  autoComplete?: string
  /** The browser stops typing at this length. */
  maxLength?: number
  /** Shows a counter, for example "12 / 200 characters". */
  max?: number
  error?: string
  /** A red border on the text box, for a problem that an `ErrorBox` explains. An `error` sets it too. */
  invalid?: boolean
  disabled?: boolean
}

/** A label, an optional hint, a text box for a few lines, an optional counter and an error line. */
export function TextAreaField({ ref, label, value, onChange, hint, placeholder, autoComplete, maxLength, max, error, invalid, disabled }: TextAreaFieldProps) {
  const id = useId()
  const countId = `${id}-count`
  const over = max !== undefined && value.length > max
  return (
    <FieldFrame id={id} label={label} hint={hint} hintPlace="above" error={error}>
      <Textarea
        ref={ref}
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        disabled={disabled}
        aria-invalid={error !== undefined || invalid === true || over ? true : undefined}
        aria-describedby={describedBy(id, { hint, error, extra: max !== undefined ? [countId] : [] })}
        className="min-h-24 text-lg"
      />
      {max !== undefined && (
        <p id={countId} className={over ? 'text-base font-heading text-danger' : 'text-base'}>
          {value.length} / {max} characters{over ? ', too long' : ''}
        </p>
      )}
    </FieldFrame>
  )
}
