/** The step that setup shows first, from setup_open() and whether a session exists. */
export type OpenStep = 'signin' | 'resume' | 'closed'

/**
 * After setup_open(). When setup is closed but the person is signed in, they can be the first
 * parent coming back after a reload, so setup claims again to find out.
 */
export function afterSetupOpen(open: boolean, signedIn: boolean): OpenStep {
  if (open) return 'signin'
  return signedIn ? 'resume' : 'closed'
}

/** After a failed claim: setup_closed means someone else is the first parent. */
export function afterClaimError(code: string): 'closed' | 'error' {
  return code === 'setup_closed' ? 'closed' : 'error'
}

/**
 * After a failed stages save on "Next". setup_closed means an earlier finish_setup already
 * worked and only its reply was lost, so setup goes on. "Finish" then calls finish_setup again,
 * which returns the link.
 */
export function afterStagesError(code: string): 'finish' | 'error' {
  return code === 'setup_closed' ? 'finish' : 'error'
}
