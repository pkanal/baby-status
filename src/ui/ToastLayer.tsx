import { useEffect } from 'react'
import { Toaster as BaseToaster, toast } from '@/components/ui/toast'
import { showToastsWith } from './notify'

/** The lazy part of `Toaster`: the toast list. Not exported from index.ts, so only `Toaster` loads it. */
export default function ToastLayer() {
  // A parent effect runs after its children's effects. So the provider below listens to `toast` before this sends.
  useEffect(() => showToastsWith((message) => toast.add(message)), [])
  return <BaseToaster />
}
