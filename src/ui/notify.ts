type NotifyKind = 'success' | 'error' | 'info'

export type NotifyMessage = { title: string; description: string | undefined; type: NotifyKind }

type Show = (message: NotifyMessage) => void

// The toast code loads only after the first message, so messages wait here until it is on the page.
const waiting: NotifyMessage[] = []
const listeners = new Set<() => void>()
let show: Show | undefined
let wanted = false

/** A short message after an action, with an optional second line of `text`. `Toaster` shows it. */
export function notify(title: string, kind: NotifyKind = 'success', text?: string) {
  const message: NotifyMessage = { title, description: text, type: kind }
  if (show) {
    show(message)
    return
  }
  waiting.push(message)
  if (!wanted) {
    wanted = true
    listeners.forEach((listener) => listener())
  }
}

/** True after the first message, so `Toaster` knows to load the toast code. */
export function toastsWanted() {
  return wanted
}

export function onToastsWanted(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** The loaded toast code calls this. It shows the waiting messages, then each new one at once. */
export function showToastsWith(next: Show) {
  show = next
  waiting.splice(0).forEach(next)
  return () => {
    show = undefined
  }
}
