import { useEffect, useId, useRef, useState } from 'react'
import { Button } from './Button'
import { Field } from './Field'
import { FieldFrame } from './FieldFrame'

type Place = {
  name: string
  /** The typed text, for example "43.65". */
  lat: string
  lng: string
  /** An IANA name, for example "America/Toronto". While it is empty, the select shows the phone's time zone. */
  timeZone: string
}

type PlaceFieldProps = {
  legend: string
  value: Place
  /** Gets the whole place. Its time zone is never empty. */
  onChange: (value: Place) => void
  /** `fields` shows the 4 fields. `saved` shows the place and "Change", which opens the fields. */
  mode: 'fields' | 'saved'
  errors?: { lat?: string; lng?: string }
}

/** The birth place, typed by hand: a name, the latitude, the longitude and the time zone. */
export function PlaceField({ legend, value, onChange, mode, errors }: PlaceFieldProps) {
  const zoneId = useId()
  const group = useRef<HTMLFieldSetElement>(null)
  const [changing, setChanging] = useState(false)
  // "Change" goes away on a tap, so the focus moves to the group that now holds the fields.
  useEffect(() => {
    if (changing) group.current?.focus()
  }, [changing])

  const place = { ...value, timeZone: value.timeZone === '' ? new Intl.DateTimeFormat().resolvedOptions().timeZone : value.timeZone }
  const set = (change: Partial<Place>) => onChange({ ...place, ...change })

  return (
    <fieldset ref={group} tabIndex={-1} className="min-w-0">
      <legend className="mb-2 text-lg font-heading">{legend}</legend>
      {mode === 'saved' && !changing ? (
        <div className="flex items-center justify-between gap-3 rounded-base border-2 border-border bg-background px-4 py-3">
          <div className="flex min-w-0 flex-col gap-1 text-sm wrap-break-word">
            <p className="text-lg font-heading">{place.name}</p>
            <p>
              {place.lat}, {place.lng}
            </p>
            <p>Time zone: {place.timeZone}</p>
          </div>
          <div className="shrink-0">
            <Button variant="neutral" size="sm" width="fit" onClick={() => setChanging(true)}>
              Change
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Field label="Birth place name" type="text" autoComplete="off" value={place.name} onChange={(name) => set({ name })} />
          <div className="grid grid-cols-2 gap-2">
            <Field label="Latitude" type="text" inputMode="decimal" autoComplete="off" value={place.lat} onChange={(lat) => set({ lat })} error={errors?.lat} />
            <Field label="Longitude" type="text" inputMode="decimal" autoComplete="off" value={place.lng} onChange={(lng) => set({ lng })} error={errors?.lng} />
          </div>
          <FieldFrame id={zoneId} label="Time zone">
            <select
              id={zoneId}
              value={place.timeZone}
              onChange={(e) => set({ timeZone: e.target.value })}
              className="h-button w-full rounded-base border-2 border-border bg-secondary-background px-3 text-lg font-base text-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              {zonesWith(place.timeZone).map((zone) => (
                <option key={zone}>{zone}</option>
              ))}
            </select>
          </FieldFrame>
        </div>
      )}
    </fieldset>
  )
}

/** Every time zone that the browser knows. A phone can report one that is not in its own list, for example "UTC". */
function zonesWith(zone: string): string[] {
  const zones = Intl.supportedValuesOf('timeZone')
  return zones.includes(zone) ? zones : [zone, ...zones]
}
