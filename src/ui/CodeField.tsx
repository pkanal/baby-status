import { useId } from 'react'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'

type CodeFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  /** A red border on the boxes, for a wrong code that an `ErrorBox` explains. An `error` sets it too. */
  invalid?: boolean
  disabled?: boolean
}

const slots = [0, 1, 2, 3, 4, 5]

/** The 6-digit email code, with a visible label and one box per digit. */
export function CodeField({ label, value, onChange, error, invalid, disabled }: CodeFieldProps) {
  const id = useId()
  const labelId = `${id}-label`
  const errorId = `${id}-error`
  const bad = invalid === true || error !== undefined ? true : undefined
  return (
    <div className="flex flex-col gap-2">
      <label id={labelId} htmlFor={id} className="text-lg font-heading">
        {label}
      </label>
      <InputOTP
        id={id}
        maxLength={6}
        value={value}
        onChange={onChange}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-labelledby={labelId}
        aria-invalid={bad}
        aria-describedby={error !== undefined ? errorId : undefined}
        containerClassName="w-full"
        className="text-base"
      >
        <InputOTPGroup className="w-full">
          {slots.map((i) => (
            <InputOTPSlot key={i} index={i} aria-invalid={bad} className="h-icon-button w-auto min-w-0 max-w-12 flex-1 text-xl font-heading" />
          ))}
        </InputOTPGroup>
      </InputOTP>
      {error !== undefined && (
        <p id={errorId} className="rounded-base border-2 border-border bg-danger px-3 py-2 text-base text-danger-foreground">
          {error}
        </p>
      )}
    </div>
  )
}
