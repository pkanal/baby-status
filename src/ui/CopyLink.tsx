import { useId } from 'react'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { BigButton } from './BigButton'

type CopyLinkProps = {
  label: string
  url: string
  buttonLabel?: string
  onCopied: (copied: boolean) => void
}

/** The shared link in a read-only field, with a copy button. */
export function CopyLink({ label, url, buttonLabel = 'Copy link', onCopied }: CopyLinkProps) {
  const id = useId()
  const copy = () => {
    navigator.clipboard.writeText(url).then(
      () => onCopied(true),
      () => onCopied(false),
    )
  }
  return (
    <Card className="bg-secondary-background" size="sm">
      <CardContent className="flex flex-col gap-3">
        <label htmlFor={id} className="text-lg font-heading">
          {label}
        </label>
        <Input id={id} readOnly value={url} className="h-button text-base" />
        <BigButton onClick={copy}>{buttonLabel}</BigButton>
      </CardContent>
    </Card>
  )
}
