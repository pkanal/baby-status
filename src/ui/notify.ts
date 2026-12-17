import { toast } from '@/components/ui/toast'

type NotifyKind = 'success' | 'error' | 'info'

/** A short message after an action, with an optional second line of `text`. `Toaster` shows it. */
export function notify(title: string, kind: NotifyKind = 'success', text?: string) {
  toast.add({ title, description: text, type: kind })
}
