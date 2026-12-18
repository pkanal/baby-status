import { rpc } from './rpc'

/** True while no one has set up the page. Open to anyone, with no sign-in. */
export function setupOpen(): Promise<boolean> {
  return rpc('setup_open')
}

/**
 * Makes the signed-in caller the first parent, and returns their name. The first parent can call
 * it again until setup is done. Raises setup_closed for anyone else.
 */
export async function claimSetup(name: string): Promise<string> {
  return (await rpc('claim_setup', { name })) ?? ''
}

/** Saves the page name and the due date. An empty due date saves none. */
export async function saveSettings(name: string, dueDate: string): Promise<void> {
  await rpc('save_settings', dueDate === '' ? { name } : { name, due_date: dueDate })
}

/** Replaces the stage list with these labels, in order. */
export async function saveStages(stages: string[]): Promise<void> {
  await rpc('save_stages', { stages })
}

/** Finishes setup and returns the first shared link secret. Raises too_few_stages. */
export function finishSetup(): Promise<string> {
  return rpc('finish_setup')
}
