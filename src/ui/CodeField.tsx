import { useId } from 'react'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'
import { FieldFrame } from './FieldFrame'
import { describedBy, fieldIds } from './fieldIds'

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
  const bad = invalid === true || error !== undefined ? true : undefined
  return (
    <FieldFrame id={id} label={label} error={error}>
      <InputOTP
        id={id}
        maxLength={6}
        value={value}
        onChange={onChange}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-labelledby={fieldIds(id).label}
        aria-invalid={bad}
        aria-describedby={describedBy(id, { error })}
        containerClassName="w-full"
        className="text-base"
      >
        <InputOTPGroup className="w-full">
          {slots.map((i) => (
            <InputOTPSlot key={i} index={i} aria-invalid={bad} className="h-icon-button w-auto min-w-0 max-w-12 flex-1 text-xl font-heading" />
          ))}
        </InputOTPGroup>
      </InputOTP>
    </FieldFrame>
  )
}
