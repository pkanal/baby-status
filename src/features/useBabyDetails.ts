import { useCallback, useEffect, useState } from 'react'
import { getStatus, type Photo } from '@/data/api'
import { errorText } from '@/data/errors'
import { shrinkPhoto } from '@/data/photo'
import { saveStatus } from './savedStatus'
import { detailsFor, failure, sharePhoto, unsharePhoto } from './sharePhoto'
import { usePhoto } from './usePhoto'

/** `menu` is false for a helper, who gets no admin menu. `photo` is the saved one. */
type DetailsData = { menu: boolean; pageName: string; you: string; photo: Photo | null }

type Errors = { photo?: string; alt?: string; save?: string }

/**
 * The details form: the photo and its description. A person who cannot open it goes home (`home`).
 * `pick` makes the picked photo small. `check` is true when the form is ready to share. `share` and
 * `remove` save, call get_status() once (F25), and set `done`.
 */
export function useBabyDetails() {
  const [data, setData] = useState<DetailsData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [home, setHome] = useState(false)
  const [alt, setAltText] = useState('')
  const [picked, setPicked] = useState<{ file: Blob; url: string } | null>(null)
  const [errors, setErrors] = useState<Errors>({})
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState<'shared' | 'removed' | null>(null)
  const saved = data?.photo ?? null
  const savedUrl = usePhoto(saved?.path ?? null)

  const load = useCallback(() => {
    getStatus()
      .then((status) => {
        const view = detailsFor(status)
        if (view === null) return setHome(true)
        setAltText(status.photo?.alt ?? '')
        return setData({ ...view, pageName: status.pageName, you: status.you, photo: status.photo })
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

  const pick = useCallback((file: File) => {
    setBusy(true)
    setErrors((old) => ({ alt: old.alt }))
    shrinkPhoto(file)
      .then((small) => setPicked({ file: small, url: URL.createObjectURL(small) }))
      .catch((err: unknown) => setErrors((old) => ({ ...old, photo: errorText(...failure(err)) })))
      .finally(() => setBusy(false))
  }, [])

  const setAlt = useCallback((text: string) => {
    setAltText(text)
    setErrors((old) => ({ photo: old.photo }))
  }, [])

  const check = (): boolean => {
    const next: Errors = {
      ...(picked === null && saved === null ? { photo: errorText('photo_unreadable') } : {}),
      ...(alt.trim() === '' ? { alt: errorText('photo_text_empty') } : {}),
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  /** Runs one write. After it, the status page opens with the new status, so it shows no old photo. */
  const write = (run: Promise<void>, result: 'shared' | 'removed') => {
    setBusy(true)
    setErrors({})
    run
      .then(async () => {
        await getStatus().then((status) => saveStatus(localStorage, status), () => undefined)
        setDone(result)
      })
      .catch((err: unknown) => {
        setErrors({ save: errorText(...failure(err)) })
        setBusy(false)
      })
  }

  const share = () => write(sharePhoto(picked?.file ?? null, saved, alt), 'shared')
  const remove = () => saved !== null && write(unsharePhoto(saved), 'removed')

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
    errors,
    busy,
    check,
    share,
    remove,
    done,
  }
}
