import { joinLink } from '@/app/routes'
import type { useNewLink } from '@/features/useNewLink'
import { Button, ConfirmDialog, CopyLink, FormDialog, notify } from '@/ui'

type NewLinkDialogsProps = { newLink: ReturnType<typeof useNewLink>; onCopied: (copied: boolean) => void }

function failed(text: string) {
  notify('Could not make a new link', 'error', text)
}

/** The "Make a new link" confirm on People, then the dialog with the new link. */
export function NewLinkDialogs({ newLink, onCopied }: NewLinkDialogsProps) {
  return (
    <>
      <ConfirmDialog
        open={newLink.confirming}
        title="Make a new shared link?"
        text="The old link stops working right away. People who already joined stay in. Send the new link to anyone who has not joined yet."
        confirmLabel="Make a new link"
        onConfirm={() => newLink.make(failed)}
        onCancel={newLink.cancel}
      />
      <FormDialog
        open={newLink.ready}
        title="New link is ready"
        text="The old link does not work now. Send this one in your family chat."
        onClose={newLink.done}
      >
        <CopyLink label="New shared link" url={joinLink(newLink.made)} onCopied={onCopied} />
        <Button variant="neutral" onClick={newLink.done}>
          Done
        </Button>
      </FormDialog>
    </>
  )
}
