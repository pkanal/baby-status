import { useEffect, useState } from 'react'

/** The path after the '#', for example '/' or '/join/abc'. An empty hash is '/'. */
export function hashPath(hash: string): string {
  const path = hash.replace(/^#/, '')
  return path.startsWith('/') ? path : '/'
}

/** A small hash router: the current path, updated on each hash change (F40). */
export function useHashRoute(): string {
  const [path, setPath] = useState(() => hashPath(window.location.hash))
  useEffect(() => {
    const onChange = () => setPath(hashPath(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return path
}
