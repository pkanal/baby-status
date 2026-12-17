import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { fieldIds } from './fieldIds'

type FieldFrameProps = {
  /** The id of the control. The label, hint and error ids come from it. */
  id: string
  label: string
  hint?: string
  /** `below` puts the hint under the control, `above` under the label. */
  hintPlace?: 'above' | 'below'
  error?: string
  /** The control, and anything that goes right under it, for example a counter. */
  children: ReactNode
}

/** The label, hint and error line that Field, TextAreaField and CodeField share. Not for screens. */
export function FieldFrame({ id, label, hint, hintPlace = 'below', error, children }: FieldFrameProps) {
  const ids = fieldIds(id)
  const hintLine = hint !== undefined && (
    <p id={ids.hint} className={hintPlace === 'above' ? 'text-sm' : 'text-base'}>
      {hint}
    </p>
  )
  return (
    <div className="flex flex-col gap-2">
      <Label id={ids.label} htmlFor={id} className="text-lg">
        {label}
      </Label>
      {hintPlace === 'above' && hintLine}
      {children}
      {hintPlace === 'below' && hintLine}
      {error !== undefined && (
        <p id={ids.error} className="rounded-base border-2 border-border bg-danger px-3 py-2 text-base text-danger-foreground">
          {error}
        </p>
      )}
    </div>
  )
}
