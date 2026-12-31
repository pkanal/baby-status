import { describe, expect, it, vi } from 'vitest'
import { maxTries, photoHolder } from './photoHolder'

/** Lets the replies of the fake loads arrive. */
const settle = () => new Promise((done) => setTimeout(done))

function setup(load = vi.fn(async (path: string) => `blob:${path}`)) {
  const [free, show] = [vi.fn(), vi.fn()]
  const holder = photoHolder(load, free, show)
  let time = 0
  /** The next 30-second check, with the same path. */
  const check = (path = 'a.jpg') => holder.open(path, (time += 1))
  return { load, free, show, holder, check }
}

describe('photoHolder', () => {
  it('downloads the same path once, while it loads and after', async () => {
    const { load, free, show, holder, check } = setup()
    holder.open('a.jpg')
    holder.open('a.jpg')
    await settle()
    holder.open('a.jpg')
    check()
    holder.online()
    await settle()
    check()
    holder.online()
    expect(load.mock.calls).toEqual([['a.jpg']])
    expect(show.mock.calls).toEqual([[''], ['blob:a.jpg']])
    expect(free).not.toHaveBeenCalled()
  })

  it('loads a new path, and frees the old photo', async () => {
    const { load, free, show, holder } = setup()
    holder.open('a.jpg')
    await settle()
    holder.open('b.jpg')
    await settle()
    expect(load).toHaveBeenCalledTimes(2)
    expect(free.mock.calls).toEqual([['blob:a.jpg']])
    expect(show).toHaveBeenLastCalledWith('blob:b.jpg')
  })

  it('frees the photo when it closes', async () => {
    const { free, show, holder } = setup()
    holder.open('a.jpg')
    await settle()
    holder.open(null)
    expect(free.mock.calls).toEqual([['blob:a.jpg']])
    expect(show).toHaveBeenLastCalledWith(null)
  })

  it('frees a photo that arrives after it closed, and never shows it', async () => {
    const { free, show, holder } = setup()
    holder.open('a.jpg')
    holder.open(null)
    await settle()
    expect(free.mock.calls).toEqual([['blob:a.jpg']])
    expect(show).not.toHaveBeenCalledWith('blob:a.jpg')
  })

  it('shows no photo after a failed load, and the next check loads it once', async () => {
    const { load, show, holder, check } = setup(vi.fn(async (path: string) => `blob:${path}`).mockRejectedValueOnce(new Error('offline')))
    holder.open('a.jpg')
    await settle()
    expect(show).toHaveBeenLastCalledWith(null)
    holder.open('a.jpg')
    expect(load, 'the same path alone starts no new try').toHaveBeenCalledTimes(1)
    for (const _ of [1, 2, 3]) {
      check()
      await settle()
    }
    expect(show.mock.calls).toEqual([[''], [null], ['blob:a.jpg']])
    expect(load).toHaveBeenCalledTimes(2)
  })

  /** Opens a path whose loads all fail, and runs more checks than it has tries. */
  async function giveUp() {
    const made = setup(vi.fn(async (): Promise<string> => Promise.reject(new Error('broken'))))
    made.holder.open('a.jpg')
    await settle()
    for (let i = 0; i < maxTries + 2; i += 1) {
      made.check()
      await settle()
    }
    return made
  }

  it('stops after 3 tries for one path', async () => {
    const { load } = await giveUp()
    expect(load).toHaveBeenCalledTimes(3)
  })

  it('starts again when the phone is online, with 3 new tries', async () => {
    const { load, holder, check } = await giveUp()
    for (const run of [holder.online, () => check(), () => check(), () => check()]) {
      run()
      await settle()
    }
    expect(load).toHaveBeenCalledTimes(6)
  })

  it('gives a new path its own 3 tries', async () => {
    const { load, holder, check } = await giveUp()
    holder.open('b.jpg')
    await settle()
    check('b.jpg')
    expect(load).toHaveBeenCalledTimes(5)
  })

  it('starts no second load while one runs', () => {
    const { load, holder, check } = setup(vi.fn(() => new Promise<string>(() => {})))
    holder.open('a.jpg')
    check()
    holder.online()
    expect(load).toHaveBeenCalledTimes(1)
  })
})
