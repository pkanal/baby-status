import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { FieldFrame } from './FieldFrame'
import { describedBy } from './fieldIds'

type FieldProps = {
  label: string
  type: 'text' | 'email' | 'date'
  autoComplete: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
  /** Shows below the input. */
  hint?: string
  error?: string
  required?: boolean
  disabled?: boolean
}

/** A label, an input, an optional hint below it and an error line. */
export function Field({ label, type, autoComplete, value, onChange, placeholder, hint, error, required, disabled }: FieldProps) {
  const id = useId()
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      <Input
        id={id}
        type={type}
        autoComplete={autoComplete}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        disabled={disabled}
        aria-invalid={error !== undefined ? true : undefined}
        aria-describedby={describedBy(id, { hint, error })}
        className="h-button text-lg aria-invalid:border-danger"
      />
    </FieldFrame>
  )
}
