import { useState, type FormEvent } from 'react'
import { useAddParent } from '@/features/useAddParent'
import { Button, ErrorBox, Field, FormDialog, notify, Stack } from '@/ui'

type AddParentDialogProps = { open: boolean; onClose: () => void; onAdded: () => void }

/** The "Add a parent" dialog on People: one email, then add_person with the role parent. */
export function AddParentDialog({ open, onClose, onAdded }: AddParentDialogProps) {
  const adding = useAddParent()
  const [email, setEmail] = useState('')
  const close = () => {
    adding.clear()
    setEmail('')
    onClose()
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    adding.add(email, () => {
      notify('Parent added')
      close()
      onAdded()
    })
  }
  return (
    <FormDialog
      open={open}
      title="Add a parent"
      text="When they sign in with this email, they become a parent right away. They type their own name."
      onClose={close}
    >
      <form onSubmit={submit}>
        <Stack>
          <Field label="Email" type="email" autoComplete="off" value={email} onChange={setEmail} required />
          {adding.error !== null && <ErrorBox text={adding.error} />}
          <Button type="submit" pending={adding.pending}>
            Add
          </Button>
        </Stack>
      </form>
    </FormDialog>
  )
}
