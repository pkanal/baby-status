import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'

type IconButtonProps = {
  /** Becomes the aria-label. */
  label: string
  icon: ReactNode
  onClick: () => void
  disabled?: boolean
}

/** A 48 px square icon button. */
export function IconButton({ label, icon, onClick, disabled }: IconButtonProps) {
  return (
    <Button
      variant="noShadow"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="size-icon-button h-icon-button text-lg"
    >
      {icon}
    </Button>
  )
}
