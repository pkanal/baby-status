import { Button } from './Button'
import { Callout } from './Callout'

type ErrorBoxProps = {
  title?: string
  text: string
  onRetry?: () => void
  retryLabel?: string
}

/** An inline error with an optional title and an optional "Try again". It is a `danger` `Callout`. */
export function ErrorBox({ title, text, onRetry, retryLabel = 'Try again' }: ErrorBoxProps) {
  const retry =
    onRetry === undefined ? undefined : (
      <Button variant="neutral" onClick={onRetry}>
        {retryLabel}
      </Button>
    )
  return (
    <Callout variant="danger" title={title} action={retry}>
      {text}
    </Callout>
  )
}
