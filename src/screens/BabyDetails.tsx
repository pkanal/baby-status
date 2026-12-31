import { useEffect, useRef, useState } from 'react'
import { adminMenu, routes } from '@/app/routes'
import { useBabyDetails } from '@/features/useBabyDetails'
import { AdminNav, BigThree, Button, ConfirmDialog, ErrorBox, Field, Heading, Loading, notify, Page, Panel, PhotoField, PlaceField, Row, Text, TextLink } from '@/ui'

/** #/details the birth photo, the name, the weight and the birth, for parents and helpers at the last stage. */
export function BabyDetails() {
  const { data, loading, error, home, retry, photoUrl, pick, alt, setAlt, text, change, kg, signs, errors, busy, check, share, shared, remove, removed } = useBabyDetails()
  const [confirming, setConfirming] = useState(false)
  const [removing, setRemoving] = useState(false)
  const saveButton = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (shared) notify('Details shared')
    if (home || shared) window.location.replace(routes.home.href)
  }, [home, shared])

  useEffect(() => {
    if (removed === 0) return
    notify('Photo removed')
    // "Remove photo" is gone now, so the focus moves to the button that is still there.
    saveButton.current?.focus()
  }, [removed])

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
  const name = text.name.trim() === '' ? data.pageName : text.name.trim()
  return (
    <Page top={menu} title="Baby details">
      {back}
      <Panel>
        <PhotoField label="Photo" photoUrl={photoUrl} onPick={pick} hint="JPG or PNG, up to 25 MB." error={errors.photo} pending={busy} />
        <Field label="Photo description" type="text" autoComplete="off" value={alt} onChange={setAlt} maxLength={120} error={errors.alt} disabled={busy} />
        <Field label="Name" type="text" autoComplete="off" value={text.name} onChange={(next) => change({ name: next })} maxLength={40} disabled={busy} />
        <Row align="halves">
          <Field label="Pounds" type="text" inputMode="numeric" autoComplete="off" suffix="lb" value={text.lb} onChange={(lb) => change({ lb })} error={errors.lb} disabled={busy} />
          <Field label="Ounces" type="text" inputMode="numeric" autoComplete="off" suffix="oz" value={text.oz} onChange={(oz) => change({ oz })} error={errors.oz} disabled={busy} />
        </Row>
        {kg !== null && <Text>{kg}</Text>}
      </Panel>
      <Panel>
        <Heading level="section">Birth</Heading>
        <Field label="Birth date" type="date" autoComplete="off" value={text.date} onChange={(date) => change({ date })} error={errors.date} disabled={busy} />
        <Field label="Birth time (optional)" type="time" autoComplete="off" value={text.time} onChange={(time) => change({ time })} disabled={busy} />
        <PlaceField legend="Birth place" mode={data.placeMode} value={text.place} onChange={(place) => change({ place })} errors={errors} />
      </Panel>
      {signs !== null && (
        <Panel>
          <BigThree name={name} signs={signs} layout="list" title="Preview of the signs" />
        </Panel>
      )}
      {errors.save !== undefined && <ErrorBox text={errors.save} />}
      <Button ref={saveButton} pending={busy} onClick={() => void check().then(setConfirming)}>
        Save and share
      </Button>
      {data.photo !== null && (
        <Button variant="neutral" pending={busy} onClick={() => setRemoving(true)}>
          Remove photo
        </Button>
      )}
      <ConfirmDialog
        open={confirming}
        title={`Share ${name}'s details?`}
        text="Everyone on the page sees the photo, name, weight and signs."
        confirmLabel="Yes, share them"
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
