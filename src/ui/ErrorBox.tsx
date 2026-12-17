import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { BigButton } from './BigButton'

type ErrorBoxProps = {
  title?: string
  text: string
  onRetry?: () => void
  retryLabel?: string
}

/** An inline error with an optional title and an optional "Try again". */
export function ErrorBox({ title, text, onRetry, retryLabel = 'Try again' }: ErrorBoxProps) {
  return (
    <Alert variant="destructive" data-part="error-box" className="flex flex-col gap-1 p-4">
      {title !== undefined && <AlertTitle className="line-clamp-none text-lg">{title}</AlertTitle>}
      <AlertDescription className="text-base">{text}</AlertDescription>
      {onRetry !== undefined && (
        <div className="mt-2 flex w-full flex-col">
          <BigButton variant="neutral" onClick={onRetry}>
            {retryLabel}
          </BigButton>
        </div>
      )}
    </Alert>
  )
}
