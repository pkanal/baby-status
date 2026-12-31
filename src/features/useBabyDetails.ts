import { useCallback, useEffect, useRef, useState } from 'react'
import { getStatus, type Status } from '@/data/api'
import { errorText } from '@/data/errors'
import { shrinkPhoto } from '@/data/photo'
import { kgLine } from './babyFacts'
import { detailsText, keepErrors, previewSigns, readDetails, readWeight, saveErrorText, shareErrors, type DetailsErrors, type DetailsText, type ReadDetails, type Signs } from './detailsForm'
import { saveStatus } from './savedStatus'
import { detailsFor, failure, shareForm, unsharePhoto } from './sharePhoto'
import { usePhoto } from './usePhoto'

/**
 * `menu` is false for a helper, who gets no admin menu. `photo`, `details` and `place` are the saved
 * ones. `placeMode` stays the same while the form is open, so a save never closes the place fields.
 */
type DetailsData = Pick<Status, 'pageName' | 'you' | 'photo' | 'details' | 'place'> & { menu: boolean; placeMode: 'fields' | 'saved' }

/**
 * The details form: the photo, the name, the weight and the birth. A person who cannot open it goes
 * home (`home`). `pick` makes the picked photo small. `check` is true when the form is ready to
 * share. `share` and `remove` save, then call get_status() once (F25). After `share`, `shared` is
 * true. `removed` counts the removed photos, and the form stays open with its text.
 */
export function useBabyDetails() {
  const [data, setData] = useState<DetailsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [home, setHome] = useState(false)
  const [text, setText] = useState<DetailsText>(() => detailsText(null, null))
  const [alt, setAltText] = useState('')
  const [picked, setPicked] = useState<{ file: Blob; url: string } | null>(null)
  // What check() read from the form, for share().
  const [ready, setReady] = useState<ReadDetails | null>(null)
  const [signs, setSigns] = useState<Signs | null>(null)
  const [errors, setErrors] = useState<DetailsErrors>({})
  const [busy, setBusy] = useState(false)
  const [shared, setShared] = useState(false)
  const [removed, setRemoved] = useState(0)
  // True once this form put the details on the page, for the error text of a photo that then fails.
  const detailsShared = useRef(false)
  const saved = data?.photo ?? null
  const savedUrl = usePhoto(saved?.path ?? null)

  const load = useCallback(() => {
    getStatus()
      .then((status) => {
        const view = detailsFor(status)
        if (view === null) return setHome(true)
        const { pageName, you, photo, details, place } = status
        setAltText(photo?.alt ?? '')
        setText(detailsText(details, place))
        return setData({ ...view, pageName, you, photo, details, place, placeMode: place === null || place.lat === null ? 'fields' : 'saved' })
      })
      .catch((err: unknown) => {
        const [code] = failure(err)
        // The status page says why a person has no access.
        if (code === 'no_access') setHome(true)
        else setError(errorText(code))
      })
  }, [])

  useEffect(load, [load])

  const retry = useCallback(() => {
    setError(null)
    load()
  }, [load])

  // Frees the picked photo when the person picks another one, and when the screen closes.
  useEffect(() => () => {
    if (picked !== null) URL.revokeObjectURL(picked.url)
  }, [picked])

  const { date, time, place } = text
  useEffect(() => {
    let current = true
    // A slow answer for an older birth never replaces a newer one. With no answer, there is no preview.
    previewSigns({ date, time, place }).then((next) => current && setSigns(next), () => current && setSigns(null))
    return () => {
      current = false
    }
  }, [date, time, place])

  const pick = useCallback((file: File) => {
    setBusy(true)
    setErrors((old) => ({ ...old, photo: undefined, save: undefined }))
    shrinkPhoto(file)
      .then((small) => setPicked({ file: small, url: URL.createObjectURL(small) }))
      .catch((err: unknown) => setErrors((old) => ({ ...old, photo: errorText(...failure(err)) })))
      .finally(() => setBusy(false))
  }, [])

  const setAlt = useCallback((next: string) => {
    setAltText(next)
    setErrors((old) => ({ ...old, alt: undefined, save: undefined }))
  }, [])

  const change = useCallback((next: Partial<DetailsText>) => {
    setText((old) => ({ ...old, ...next }))
    setErrors((old) => keepErrors(old, text, next))
  }, [text])

  const check = async (): Promise<boolean> => {
    try {
      const { errors: wrong, ...read } = await readDetails(text)
      const next = { ...wrong, ...shareErrors({ hasPhoto: picked !== null || saved !== null, alt, details: read.details, saved: data?.details ?? null }) }
      setErrors(next)
      setReady(read)
      return Object.keys(next).length === 0
    } catch {
      // The code for the signs loads on its own, and that can fail on a weak connection.
      setErrors({ save: errorText('network') })
      return false
    }
  }

  /** Runs one save. After it, the status page opens with the new status, so it shows nothing old. */
  const write = (run: Promise<void>, then: () => void, textOf: (code: string) => string = errorText) => {
    setBusy(true)
    setErrors({})
    run
      .then(async () => {
        await getStatus().then((status) => saveStatus(localStorage, status), () => undefined)
        // First, so then() can move the focus to a button.
        setBusy(false)
        then()
      })
      .catch((err: unknown) => {
        setErrors({ save: textOf(failure(err)[0]) })
        setBusy(false)
      })
  }

  const share = () => {
    if (data === null || ready === null) return
    // A retry after a failed photo starts from the saved details, so it sends only the photo.
    const keep = () => {
      detailsShared.current = true
      setData({ ...data, ...ready })
    }
    write(shareForm({ ...ready, picked: picked?.file ?? null, alt }, data, keep), () => setShared(true), (code) => saveErrorText(code, detailsShared.current))
  }

  const remove = () => {
    if (saved === null) return
    write(unsharePhoto(saved), () => {
      setData((old) => old && { ...old, photo: null })
      setPicked(null)
      setAltText('')
      setRemoved((count) => count + 1)
    })
  }

  const { weightOz } = readWeight(text.lb, text.oz)
  return {
    data,
    loading: data === null && error === null,
    error,
    home,
    retry,
    photoUrl: picked?.url ?? savedUrl ?? undefined,
    pick,
    alt,
    setAlt,
    text,
    change,
    kg: weightOz === null ? null : kgLine(weightOz),
    signs,
    errors,
    busy,
    check,
    share,
    shared,
    remove,
    removed,
  }
}
