import { useId } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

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
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const described = [hint !== undefined && hintId, error !== undefined && errorId].filter(Boolean).join(' ')
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id} className="text-lg">
        {label}
      </Label>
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
        aria-describedby={described === '' ? undefined : described}
        className="h-button text-lg aria-invalid:border-danger"
      />
      {hint !== undefined && (
        <p id={hintId} className="text-base">
          {hint}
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
