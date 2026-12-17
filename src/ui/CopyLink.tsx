import { useId, type ReactNode } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { BigButton } from './BigButton'

type CopyLinkProps = {
  label: string
  url: string
  hint?: string
  /** `top` puts the hint under the label, `bottom` under the buttons. */
  hintPlace?: 'top' | 'bottom'
  buttonLabel?: string
  /** A second action under "Copy link", for example a `BigButton`. */
  second?: ReactNode
  onCopied: (copied: boolean) => void
}

/** The shared link in a read-only field, with a copy button. */
export function CopyLink({ label, url, hint, hintPlace = 'top', buttonLabel = 'Copy link', second, onCopied }: CopyLinkProps) {
  const id = useId()
  const hintId = `${id}-hint`
  const copy = () => {
    navigator.clipboard.writeText(url).then(
      () => onCopied(true),
      () => onCopied(false),
    )
  }
  const hintLine = hint !== undefined && (
    <p id={hintId} className="text-base">
      {hint}
    </p>
  )
  return (
    <Card className="bg-secondary-background" size="sm">
      <CardContent className="flex flex-col gap-3">
        <label htmlFor={id} className="text-lg font-heading">
          {label}
        </label>
        {hintPlace === 'top' && hintLine}
        <Input id={id} readOnly value={url} aria-describedby={hint !== undefined ? hintId : undefined} className="h-button text-base" />
        <BigButton onClick={copy}>{buttonLabel}</BigButton>
        {second}
        {hintPlace === 'bottom' && hintLine}
      </CardContent>
    </Card>
  )
}
