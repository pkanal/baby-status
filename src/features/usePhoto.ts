import { useEffect, useState } from 'react'
import { loadPhoto } from '@/data/photo'
import { photoHolder } from './photoHolder'

/**
 * The address of the birth photo for an <img>: '' while it loads, null for no photo and for a
 * failed load. It downloads each path once. When a phone with a failed load is online again, it
 * tries once more. It frees the photo when the path changes and when the screen closes.
 */
export function usePhoto(path: string | null): string | null {
  const [url, setUrl] = useState<string | null>(path === null ? null : '')
  const [holder] = useState(() => photoHolder(loadPhoto, (old) => URL.revokeObjectURL(old), setUrl))

  useEffect(() => holder.open(path), [holder, path])

  useEffect(() => {
    window.addEventListener('online', holder.retry)
    return () => {
      window.removeEventListener('online', holder.retry)
      holder.open(null)
    }
  }, [holder])

  return url
}
