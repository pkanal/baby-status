// The photo code in a real browser. No screen uses it yet, so the test builds src/data/photo.ts on its own.
import { fileURLToPath } from 'node:url'
import { expect, test } from '@playwright/test'
import { build } from 'vite'

test.skip(({ colorScheme }) => colorScheme !== 'light', 'The photo code is the same in both themes.')

/** src/data/photo.ts and its imports as one browser module. */
async function photoCode(): Promise<string> {
  const built = await build({
    configFile: false,
    logLevel: 'error',
    define: { __APP_VERSION__: '"e2e"' },
    resolve: { alias: { '@': fileURLToPath(new URL('../src', import.meta.url)) } },
    build: { write: false, minify: false, lib: { entry: fileURLToPath(new URL('../src/data/photo.ts', import.meta.url)), formats: ['es'] } },
  })
  const [result] = Array.isArray(built) ? built : [built]
  const chunk = result !== undefined && 'output' in result ? result.output[0] : undefined
  if (chunk === undefined) throw new Error('Vite built no photo code.')
  return chunk.code
}

/**
 * An EXIF block, as a phone writes it: orientation 6 (turn a quarter right to see it upright) and a GPS
 * place. Each number is big-endian.
 */
function exifBlock(): number[] {
  const u16 = (n: number) => [n >> 8, n & 255]
  const u32 = (n: number) => [...u16(n >>> 16), ...u16(n & 65535)]
  const entry = (tag: number, type: number, count: number, value: number[]) => [...u16(tag), ...u16(type), ...u32(count), ...value]
  const tiff = [
    ...[0x4d, 0x4d, 0, 42], ...u32(8),
    // At 8: the orientation, and the address of the GPS list.
    ...u16(2), ...entry(0x0112, 3, 1, [0, 6, 0, 0]), ...entry(0x8825, 4, 1, u32(38)), ...u32(0),
    // At 38: "N", and the address of the latitude: 3 fractions at 68.
    ...u16(2), ...entry(1, 2, 2, [0x4e, 0, 0, 0]), ...entry(2, 5, 3, u32(68)), ...u32(0),
    ...[10, 1, 20, 1, 30, 1].flatMap(u32),
  ]
  const body = [0x45, 0x78, 0x69, 0x66, 0, 0, ...tiff]
  return [0xff, 0xe1, ...u16(body.length + 2), ...body]
}

test('a phone photo comes out small, upright and with no GPS data, and a see-through PNG gets a white background', async ({ page }) => {
  await page.goto('/')
  const code = `data:text/javascript;base64,${Buffer.from(await photoCode()).toString('base64')}`
  const seen = await page.evaluate(async (sent) => {
    const { shrinkPhoto }: { shrinkPhoto: (file: File) => Promise<Blob> } = await import(sent.code)

    // The camera's own pixels: 4000 x 3000, blue on the left and yellow on the right.
    const canvas = document.createElement('canvas')
    canvas.width = 4000
    canvas.height = 3000
    const draw = canvas.getContext('2d')
    if (draw === null) throw new Error('no canvas')
    draw.fillStyle = 'blue'
    draw.fillRect(0, 0, 2000, 3000)
    draw.fillStyle = 'yellow'
    draw.fillRect(2000, 0, 2000, 3000)
    const plain = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg'))
    if (plain === null) throw new Error('no JPEG')
    const picked = new File([plain.slice(0, 2), new Uint8Array(sent.exif), plain.slice(2)], 'IMG_1.jpg', { type: 'image/jpeg' })

    // Safari adds an EXIF block of its own to a canvas JPEG, with only the size and the color space. Chromium adds none.
    /** True when the file has an EXIF block: a JPEG marker FF E1 before the pixels. */
    const hasExif = async (blob: Blob) => {
      const bytes = new DataView(await blob.arrayBuffer())
      for (let at = 2; bytes.getUint16(at) !== 0xffda; at += 2 + bytes.getUint16(at + 2)) if (bytes.getUint16(at) === 0xffe1) return true
      return false
    }

    const photo = await shrinkPhoto(picked)
    const bitmap = await createImageBitmap(photo)
    draw.drawImage(bitmap, 0, 0)
    const blueAt = (x: number, y: number) => (draw.getImageData(x, y, 1, 1).data[2] ?? 0) > 128
    const [topIsBlue, bottomIsBlue] = [blueAt(600, 100), blueAt(600, 1500)]

    // A PNG with nothing drawn on it, so every pixel is see-through.
    const clear = document.createElement('canvas')
    const clearPng = await new Promise<Blob | null>((resolve) => clear.toBlob(resolve))
    if (clearPng === null) throw new Error('no PNG')
    draw.drawImage(await createImageBitmap(await shrinkPhoto(new File([clearPng], 'clear.png'))), 0, 0)
    const background = [...draw.getImageData(10, 10, 1, 1).data]

    return {
      pickedExif: await hasExif(picked),
      exif: await hasExif(photo),
      type: photo.type,
      size: [bitmap.width, bitmap.height],
      topIsBlue,
      bottomIsBlue,
      background,
      notAPhoto: await shrinkPhoto(new File(['not a photo'], 'notes.txt')).catch((e: { code?: string }) => e.code),
    }
  }, { code, exif: exifBlock() })

  expect(seen).toEqual({
    pickedExif: true,
    exif: false,
    type: 'image/jpeg',
    // The camera's left side is the top of the upright photo.
    size: [1200, 1600],
    topIsBlue: true,
    bottomIsBlue: false,
    background: [255, 255, 255, 255],
    notAPhoto: 'photo_unreadable',
  })
})
