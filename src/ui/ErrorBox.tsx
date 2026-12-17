import { Alert, AlertDescription } from '@/components/ui/alert'
import { BigButton } from './BigButton'

type ErrorBoxProps = {
  text: string
  onRetry?: () => void
  retryLabel?: string
}

/** An inline error with an optional "Try again". */
export function ErrorBox({ text, onRetry, retryLabel = 'Try again now' }: ErrorBoxProps) {
  return (
    <Alert variant="destructive" data-part="error-box" className="flex flex-col gap-3 p-4">
      <AlertDescription className="text-lg">{text}</AlertDescription>
      {onRetry !== undefined && (
        <BigButton variant="neutral" onClick={onRetry}>
          {retryLabel}
        </BigButton>
      )}
    </Alert>
  )
}
