import { useId } from 'react'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

type TextAreaFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  /** Shows above the text box. */
  hint?: string
  placeholder?: string
  /** The browser stops typing at this length. */
  maxLength?: number
  /** Shows a counter, for example "12 / 200 characters". */
  max?: number
  error?: string
  disabled?: boolean
}

/** A label, an optional hint, a text box for a few lines, an optional counter and an error line. */
export function TextAreaField({ label, value, onChange, hint, placeholder, maxLength, max, error, disabled }: TextAreaFieldProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const countId = `${id}-count`
  const errorId = `${id}-error`
  const over = max !== undefined && value.length > max
  const described = [hint !== undefined && hintId, max !== undefined && countId, error !== undefined && errorId].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-lg">
        {label}
      </Label>
      {hint !== undefined && (
        <p id={hintId} className="text-sm">
          {hint}
        </p>
      )}
      <Textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        disabled={disabled}
        aria-invalid={error !== undefined || over ? true : undefined}
        aria-describedby={described === '' ? undefined : described}
        className="min-h-24 text-lg"
      />
      {max !== undefined && (
        <p id={countId} className={over ? 'text-base font-heading' : 'text-base'}>
          {value.length} / {max} characters{over ? ', too long' : ''}
        </p>
      )}
      {error !== undefined && (
        <p id={errorId} className="rounded-base border-2 border-border bg-danger px-3 py-2 text-base text-danger-foreground">
          {error}
        </p>
      )}
    </div>
  )
}
