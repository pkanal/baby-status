import { useEffect, useState } from 'react'
import { loadPhoto } from '@/data/photo'
import { photoHolder } from './photoHolder'

/**
 * The address of the birth photo for an <img>: '' while it loads, null for no photo and for a
 * failed load. It downloads each path once. After a failed load it tries again when `checked`, the
 * time of the last 30-second check, changes, and when the phone is online again. It frees the photo
 * when the path changes and when the screen closes.
 */
export function usePhoto(path: string | null, checked?: number): string | null {
  const [url, setUrl] = useState<string | null>(path === null ? null : '')
  const [holder] = useState(() => photoHolder(loadPhoto, (old) => URL.revokeObjectURL(old), setUrl))

  useEffect(() => holder.open(path, checked), [holder, path, checked])

  useEffect(() => {
    window.addEventListener('online', holder.online)
    return () => {
      window.removeEventListener('online', holder.online)
      holder.open(null)
    }
  }, [holder])

  return url
}
