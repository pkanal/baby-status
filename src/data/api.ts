import { rpc } from './rpc'

/** Keeps the project awake, and shows that the page can reach the database. */
export function ping(): Promise<string> {
  return rpc('ping')
}
