import { toast } from '@/components/ui/toast'

type NotifyKind = 'success' | 'error' | 'info'

/** A short message after an action. `Toaster` shows it. */
export function notify(text: string, kind: NotifyKind = 'success') {
  toast.add({ title: text, type: kind })
}
