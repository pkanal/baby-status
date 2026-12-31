import { useEffect, useState } from 'react'
import { adminMenu, routes } from '@/app/routes'
import { useBabyDetails } from '@/features/useBabyDetails'
import { AdminNav, Button, ConfirmDialog, ErrorBox, Field, Loading, notify, Page, Panel, PhotoField, TextLink } from '@/ui'

/** #/details the birth photo and its description, for parents and helpers at the last stage. */
export function BabyDetails() {
  const { data, loading, error, home, retry, photoUrl, pick, alt, setAlt, errors, busy, check, share, remove, done } = useBabyDetails()
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(false)

  useEffect(() => {
    if (done === 'shared') notify('Photo shared', 'success', 'Everyone now sees the photo.')
    if (home || done !== null) window.location.replace(routes.home.href)
  }, [home, done])

  const back = <TextLink href={routes.home.href}>‹ Back to Home</TextLink>

  if (data === null) {
    return (
      <Page title="Baby details">
        {back}
        {loading || home ? <Loading label="Loading the details" /> : <ErrorBox text={error ?? ''} onRetry={retry} />}
      </Page>
    )
  }

  const menu = data.menu ? <AdminNav pageName={data.pageName} you={data.you} items={adminMenu} active={routes.home.href} /> : undefined
  return (
    <Page top={menu} title="Baby details" subtitle="Guests see these on the page after you save.">
      {back}
      <Panel>
        <PhotoField label="Photo" photoUrl={photoUrl} onPick={pick} hint="A JPG or PNG photo, up to 25 MB." error={errors.photo} pending={busy} />
        <Field
          label="Photo description"
          type="text"
          autoComplete="off"
          value={alt}
          onChange={setAlt}
          maxLength={120}
          hint="Screen readers read this out for people who cannot see the photo."
          error={errors.alt}
          disabled={busy}
        />
      </Panel>
      {errors.save !== undefined && <ErrorBox text={errors.save} />}
      <Button pending={busy} onClick={() => setConfirming(check())}>
        Save and share
      </Button>
      {data.photo !== null && (
        <Button variant="neutral" pending={busy} onClick={() => setRemoving(true)}>
          Remove photo
        </Button>
      )}
      <ConfirmDialog
        open={confirming}
        title="Share the photo?"
        text="Everyone on the page sees the photo. You can change it later."
        confirmLabel="Yes, share it"
        onConfirm={() => {
          setConfirming(false)
          share()
        }}
        onCancel={() => setConfirming(false)}
      />
      <ConfirmDialog
        open={removing}
        title="Remove the photo?"
        text="Nobody on the page can see it after that."
        confirmLabel="Yes, remove it"
        onConfirm={() => {
          setRemoving(false)
          remove()
        }}
        onCancel={() => setRemoving(false)}
      />
    </Page>
  )
}
