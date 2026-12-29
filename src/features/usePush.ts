import { useCallback, useEffect, useRef, useState } from 'react'
import { removePhone, savePhone } from '@/data/api'
import { accessToken } from '@/data/auth'
import { errorText } from '@/data/errors'
import { AppError } from '@/data/rpc'
import { alertsView, phoneKeys, type AlertsView } from './alerts'
import { isIphoneBrowser } from './homeScreenApp'

/** How long "Turn on alerts" waits for the service worker, for example on a browser that refused it. */
const workerWaitMs = 10_000

const canPush = () => 'PushManager' in window && 'Notification' in window && 'serviceWorker' in navigator
const permission = () => (canPush() ? Notification.permission : 'default')
const viewOf = (subscribed: boolean): AlertsView =>
  alertsView({ iphoneBrowser: isIphoneBrowser(), canPush: canPush(), permission: permission(), subscribed })

/** This browser's push subscription, or null. */
async function currentSubscription(): Promise<PushSubscription | null> {
  if (permission() !== 'granted') return null
  const registration = await navigator.serviceWorker.getRegistration()
  return (await registration?.pushManager.getSubscription()) ?? null
}

async function save(subscription: PushSubscription): Promise<void> {
  const phone = phoneKeys(subscription.toJSON())
  if (phone === null) throw new AppError('unknown')
  await savePhone(phone)
}

/** The running service worker. A push needs it. */
function worker(): Promise<ServiceWorkerRegistration> {
  const late = new Promise<never>((_resolve, reject) => {
    setTimeout(() => reject(new AppError('unknown')), workerWaitMs)
  })
  return Promise.race([navigator.serviceWorker.ready, late])
}

/** Makes the subscription and saves it. With no push key in the build, the browser refuses, and that is an error. */
async function subscribe(): Promise<void> {
  const { pushManager } = await worker()
  const subscription = await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: import.meta.env.VITE_VAPID_PUBLIC_KEY ?? '',
  })
  try {
    await save(subscription)
  } catch (err) {
    // The server does not know this phone, so the browser forgets it too, and alerts stay off.
    await subscription.unsubscribe().catch(() => false)
    throw err
  }
}

/** The server goes first. If it fails, the phone keeps its subscription, so the panel says "on" and a new tap works. */
async function unsubscribe(): Promise<void> {
  const subscription = await currentSubscription()
  if (subscription === null) return
  await removePhone(subscription.endpoint)
  await subscription.unsubscribe()
}

/**
 * Alerts on this phone: on, off, blocked, or not possible in this browser. `view` is null until the
 * browser has answered. `changed` counts the finished taps, so the screen can move focus.
 * Each tap calls `reload` once, which is one get_status() (F25), after a refused write too.
 */
export function usePush(reload: () => Promise<void>) {
  const [view, setView] = useState<AlertsView | null>(() => (permission() === 'granted' && !isIphoneBrowser() ? null : viewOf(false)))
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [changed, setChanged] = useState(0)
  // True while a tap runs, so a check that ends in the middle does not show an old answer.
  const busy = useRef(false)

  const check = useCallback(async () => {
    const subscription = await currentSubscription().catch(() => null)
    if (!busy.current) setView(viewOf(subscription !== null))
    return subscription
  }, [])

  useEffect(() => {
    // The browser keeps its subscription when another person signs in, and when an admin removes and
    // restores a person. So a phone with alerts on saves itself again, and the row is this person's.
    // A failure shows nothing: the next open tries again.
    const sync = async () => {
      const subscription = await check()
      if (subscription !== null && (await accessToken()) !== null) await save(subscription)
    }
    sync().catch(() => undefined)
    // A person can come back from the phone settings, where they allowed or blocked alerts.
    const onChange = () => {
      if (document.visibilityState === 'visible') void check()
    }
    document.addEventListener('visibilitychange', onChange)
    return () => document.removeEventListener('visibilitychange', onChange)
  }, [check])

  const run = useCallback(
    async (work: Promise<void>) => {
      busy.current = true
      setPending(true)
      setError(null)
      await work.catch((err: unknown) => setError(errorText(err instanceof AppError ? err.code : 'unknown')))
      busy.current = false
      await check()
      await reload()
      setPending(false)
      setChanged((n) => n + 1)
    },
    [check, reload],
  )

  const turnOn = useCallback(() => {
    // iPhone shows the question only when the request is the first thing after the tap.
    const asked = Notification.requestPermission()
    void run(asked.then((answer) => (answer === 'granted' ? subscribe() : undefined)))
  }, [run])

  const turnOff = useCallback(() => void run(unsubscribe()), [run])

  return { view, pending, error, changed, turnOn, turnOff }
}
