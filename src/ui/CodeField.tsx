import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'

type CodeFieldProps = {
  label: string
  value: string
  onChange: (value: string) => void
  error?: string
  disabled?: boolean
}

const slots = [0, 1, 2, 3, 4, 5]

/** The 6-digit email code, one box per digit. */
export function CodeField({ label, value, onChange, error, disabled }: CodeFieldProps) {
  return (
    <div className="flex flex-col gap-2">
      <InputOTP
        maxLength={6}
        value={value}
        onChange={onChange}
        disabled={disabled}
        inputMode="numeric"
        autoComplete="one-time-code"
        aria-label={label}
        aria-invalid={error !== undefined ? true : undefined}
        className="text-base"
      >
        <InputOTPGroup>
          {slots.map((i) => (
            <InputOTPSlot key={i} index={i} className="size-icon-button text-xl font-heading" />
          ))}
        </InputOTPGroup>
      </InputOTP>
      {error !== undefined && (
        <p className="rounded-base border-2 border-border bg-danger px-3 py-2 text-base text-danger-foreground">{error}</p>
      )}
    </div>
  )
}
