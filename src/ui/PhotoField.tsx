import { useId, useRef } from 'react'
import { BabyPhoto } from './BabyPhoto'
import { Button } from './Button'
import { Emoji } from './Emoji'
import { FieldFrame } from './FieldFrame'
import { describedBy } from './fieldIds'

type PhotoFieldProps = {
  label: string
  /** The photo that is picked or saved. Leave it out for no photo. An empty string shows a loading box. */
  photoUrl?: string
  /** Gets the file that the person picked. */
  onPick: (file: File) => void
  hint: string
  error?: string
  pending?: boolean
}

/** A label, the photo or an empty box, and a button that opens the photo picker of the phone. */
export function PhotoField({ label, photoUrl, onPick, hint, error, pending }: PhotoFieldProps) {
  const id = useId()
  const input = useRef<HTMLInputElement>(null)
  return (
    <FieldFrame id={id} label={label} hint={hint} error={error}>
      {photoUrl === undefined ? (
        <div className="flex aspect-4/3 w-40 items-center justify-center rounded-base border-2 border-dashed border-border bg-background text-4xl">
          <Emoji>📷</Emoji>
        </div>
      ) : (
        <BabyPhoto src={photoUrl} alt="The photo you picked" size="sm" />
      )}
      {/* The browser's own file button cannot have our look, so it is hidden and the button opens it. */}
      <input
        ref={input}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/heic"
        hidden
        disabled={pending}
        onChange={(e) => {
          const file = e.target.files?.[0]
          // Empty again, so the same file can be picked a second time after an error.
          e.target.value = ''
          if (file !== undefined) onPick(file)
        }}
      />
      <Button variant="neutral" size="sm" pending={pending} describedBy={describedBy(id, { hint, error })} onClick={() => input.current?.click()}>
        {photoUrl === undefined ? 'Pick a photo' : 'Pick a different photo'}
      </Button>
    </FieldFrame>
  )
}
