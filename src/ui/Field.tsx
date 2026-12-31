import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { FieldFrame } from './FieldFrame'
import { describedBy } from './fieldIds'

type FieldProps = {
  label: string
  type: 'text' | 'email' | 'date' | 'time' | 'number'
  /** The phone keyboard, when `type` does not pick the right one. */
  inputMode?: 'decimal' | 'numeric'
  autoComplete: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Shows below the input. */
  hint?: string
  /** A unit after the input, for example "lb". */
  suffix?: string
  error?: string
  required?: boolean
  disabled?: boolean
  /** The most characters a person can type. */
  maxLength?: number
}

/** A label, an input with an optional unit after it, an optional hint below it and an error line. */
export function Field({ label, type, inputMode, autoComplete, value, onChange, placeholder, hint, suffix, error, required, disabled, maxLength }: FieldProps) {
  const id = useId()
  const input = (
    <Input
      id={id}
      type={type}
      inputMode={inputMode}
      autoComplete={autoComplete}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      required={required}
      disabled={disabled}
      maxLength={maxLength}
      aria-invalid={error !== undefined ? true : undefined}
      aria-describedby={describedBy(id, { hint, error })}
      className="h-button text-lg aria-invalid:border-danger"
    />
  )
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      {suffix === undefined ? input : (
        <div className="flex items-center gap-2">
          {input}
          <span className="text-lg font-heading">{suffix}</span>
        </div>
      )}
    </FieldFrame>
  )
}
