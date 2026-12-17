import { rpc } from './rpc'

/** True while no one has set up the page. Open to anyone, with no sign-in. */
export function setupOpen(): Promise<boolean> {
  return rpc('setup_open')
}

/** Makes the signed-in caller the first parent. Raises setup_closed if someone was first. */
export async function claimSetup(name: string): Promise<void> {
  await rpc('claim_setup', { name })
}
