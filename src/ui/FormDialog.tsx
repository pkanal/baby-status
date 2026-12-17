import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'

type FormDialogProps = {
  open: boolean
  title: string
  text: string
  /** The fields and the submit button. */
  children: ReactNode
  onClose: () => void
}

/** A dialog with a title, text and a form. Focus moves in, and goes back to the opener on close. */
export function FormDialog({ open, title, text, children, onClose }: FormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="gap-5">
        <DialogHeader className="pr-12 text-left">
          <DialogTitle className="text-2xl">{title}</DialogTitle>
          <DialogDescription className="text-lg">{text}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">{children}</div>
      </DialogContent>
    </Dialog>
  )
}
