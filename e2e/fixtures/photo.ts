import type { Page } from '@playwright/test'
import type { ScreenState } from '@e2e/harness'
import { authFixtures } from './auth'
import { fixtureNames } from './names'
import { statusFixtures } from './status'

/** The paths and the description of the test photos. */
export const [photoPath, newPath] = ['00000000-0000-4000-8000-00000000000a.jpg', '00000000-0000-4000-8000-00000000000b.jpg']
export const photoAlt = 'A drawn baby, asleep in a soft hat'

/**
 * Draws a baby face as a JPEG in the browser, so the repo holds no image. It is no real person. The
 * face is in the center, and the band at each edge shows what the 4 to 3 box cuts off.
 */
export function drawPhoto(page: Page, width = 1200, height = 900): Promise<string> {
  return page.evaluate(([w, h]) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h })
    const draw = canvas.getContext('2d')
    if (draw === null) throw new Error('no canvas')
    const [x, y, r] = [w / 2, h / 2, Math.min(w, h) * 0.3]
    const circle = (color: string, cx: number, cy: number, size: number, from = 0, to = Math.PI * 2) => {
      draw.fillStyle = color
      draw.beginPath()
      draw.arc(cx, cy, size, from, to)
      draw.fill()
    }
    draw.fillStyle = 'tomato'
    draw.fillRect(0, 0, w, h)
    draw.fillStyle = 'lightblue'
    draw.fillRect(w * 0.05, h * 0.05, w * 0.9, h * 0.9)
    circle('wheat', x, y, r)
    circle('steelblue', x, y - r * 0.25, r, Math.PI, 0)
    for (const side of [-1, 1]) circle('saddlebrown', x + side * r * 0.4, y + r * 0.15, r * 0.08)
    circle('indianred', x, y + r * 0.5, r * 0.15, 0, Math.PI)
    return canvas.toDataURL('image/jpeg', 0.9).split(',')[1] ?? ''
  }, [width, height] as const)
}

/**
 * Fakes the Storage API in the browser, before openState(): each load gives a drawn photo. It fakes
 * fetch() itself, because openState() answers every other call to the server. `works` is false for a
 * phone that cannot load a file. storageCalls() lists the calls.
 */
export async function fakeStorage(page: Page, { width, height, works = true }: { width?: number; height?: number; works?: boolean } = {}) {
  const jpeg = await drawPhoto(page, width, height)
  await page.addInitScript(([base64, ok]) => {
    const calls: string[] = []
    Object.assign(window, { storageCalls: calls })
    const real = window.fetch
    window.fetch = async (input, init) => {
      const address = input instanceof Request ? input.url : String(input)
      if (!address.includes('/storage/v1/object/')) return real(input, init)
      const method = init?.method ?? 'GET'
      calls.push(`${method} ${address.split('/').at(-1) ?? ''}`)
      if (!ok) throw new TypeError('Failed to fetch')
      return method === 'GET' ? new Response(Uint8Array.from(atob(base64), (c) => c.charCodeAt(0)), { headers: { 'content-type': 'image/jpeg' } }) : new Response('{}')
    }
  }, [jpeg, works] as const)
}

/** Each Storage API call since the page opened, for example "GET 0000.jpg", oldest first. */
export const storageCalls = (page: Page) =>
  page.evaluate((): string[] => {
    const calls: unknown = Reflect.get(window, 'storageCalls')
    return Array.isArray(calls) ? calls.map(String) : []
  })

/** Waits until the photo is on screen, so a screenshot never misses it. */
export async function photoShown(page: Page) {
  const photo = page.locator('img')
  await photo.waitFor()
  await photo.evaluate((img) => (img instanceof HTMLImageElement ? img.decode() : undefined))
}

/** The states that show a photo, with its size in pixels. A tall photo shows what the 4 to 3 box cuts off. */
export const statesWithPhoto: Record<string, { width: number; height: number }> = {
  'home photo': { width: 1200, height: 900 },
  'home photo-tall': { width: 900, height: 1200 },
  'home born-v2': { width: 1200, height: 900 },
  'home born-v2-no-time': { width: 1200, height: 900 },
  'home closed-v2': { width: 1200, height: 900 },
  'details preview': { width: 1200, height: 900 },
  'details confirm': { width: 1200, height: 900 },
  'details remove-confirm': { width: 1200, height: 900 },
}
/** The state where a person picks a file that is too big. */
export const stateTooBig = 'details photo-too-big'

/** Picks a file in the photo field: a JPEG in base64, or a file of `mb` MB, made in the browser. */
export async function pickFile(page: Page, file: { jpeg: string } | { mb: number }) {
  await page.locator('input[type="file"]').evaluate((input, sent) => {
    if (!(input instanceof HTMLInputElement)) return
    const bytes = 'mb' in sent ? new Uint8Array(sent.mb * 1024 * 1024) : Uint8Array.from(atob(sent.jpeg), (c) => c.charCodeAt(0))
    const picked = new DataTransfer()
    picked.items.add(new File([bytes], 'photo.jpg', { type: 'image/jpeg' }))
    input.files = picked.files
    input.dispatchEvent(new Event('change', { bubbles: true }))
  }, file)
}

const place = { place_name: fixtureNames[7], lat: 43.65, lng: -79.38, time_zone: 'America/Toronto' }
const robin = { baby_name: fixtureNames[6], weight_oz: 116, born_on: '2030-06-03', born_at: '04:12', sun_sign: 'Gemini', moon_sign: 'Cancer', rising_sign: 'Taurus' }

/** The page at the last stage with a photo or with every detail, and the same pages for a parent. Only a parent gets the place. */
export function photoFixtures(now: Date) {
  const { born, closed, minutesAgo } = statusFixtures(now)
  const withPhoto = { ...born, notes_changed_at: minutesAgo(1), photo_path: photoPath, photo_alt: photoAlt }
  const withDetails = { ...withPhoto, ...robin }
  return {
    born, withPhoto, withDetails,
    bornParent: { ...born, role: 'parent', ...place },
    withPhotoParent: { ...withPhoto, role: 'parent', ...place },
    withDetailsParent: { ...withDetails, role: 'parent', ...place },
    closedDetails: { ...closed, ...robin, photo_path: photoPath, photo_alt: photoAlt },
  }
}

/** The last stage on the status page: with no details, with the photo, with every detail, and closed. */
export function photoStates(now: Date) {
  const { savedSession } = authFixtures(now)
  const { born, withPhoto, withDetails, closedDetails } = photoFixtures(now)
  const at = (row: typeof born, ready: string) => ({ rpc: { get_status: { body: [row] } }, storage: savedSession, shows: 'filled', ready }) as const
  const photo = at(withPhoto, 'Note from Robin Example')
  return {
    photo,
    'photo-tall': photo,
    'born-v2-no-details': at(born, 'Note from Robin Example'),
    'born-v2': at(withDetails, 'Robin\'s big three'),
    'born-v2-no-time': at({ ...withDetails, born_at: null, rising_sign: null }, 'Robin\'s signs'),
    'closed-v2': at(closedDetails, 'Robin\'s big three'),
  } satisfies Record<string, ScreenState>
}

/** The details form (`#/details`) with its states. */
export function detailsStates(now: Date) {
  const { savedSession } = authFixtures(now)
  const { bornParent, withDetailsParent } = photoFixtures(now)
  const rpc: ScreenState['rpc'] = { get_status: { body: [bornParent] } }
  const full: ScreenState['rpc'] = { get_status: { body: [withDetailsParent] } }
  return {
    details: {
      hash: '#/details',
      list: false,
      states: {
        loading: { rpc: { get_status: 'hang' }, storage: savedSession },
        error: { rpc: { get_status: 'offline' }, storage: savedSession },
        empty: { rpc, storage: savedSession, shows: 'filled', ready: 'Photo description' },
        preview: { rpc: full, storage: savedSession, shows: 'filled', ready: 'Rising in Taurus', dialog: 'Save and share' },
        confirm: { rpc: full, storage: savedSession, steps: [{ click: 'Save and share' }], shows: 'filled', ready: 'Share Robin\'s details?' },
        'remove-confirm': { rpc: full, storage: savedSession, steps: [{ click: 'Remove photo' }], shows: 'filled', ready: 'Remove the photo?' },
        'photo-too-big': { rpc, storage: savedSession, shows: 'filled', ready: 'Photo description' },
      } satisfies Record<string, ScreenState>,
    },
  }
}
