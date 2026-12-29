import { describe, expect, it, vi } from 'vitest'
import { photoHolder } from './photoHolder'

/** Lets the replies of the fake loads arrive. */
const settle = () => new Promise((done) => setTimeout(done))

function setup(load = vi.fn(async (path: string) => `blob:${path}`)) {
  const [free, show] = [vi.fn(), vi.fn()]
  return { load, free, show, holder: photoHolder(load, free, show) }
}

describe('photoHolder', () => {
  it('downloads the same path once, while it loads and after', async () => {
    const { load, free, show, holder } = setup()
    holder.open('a.jpg')
    holder.open('a.jpg')
    await settle()
    holder.open('a.jpg')
    holder.retry()
    await settle()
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

  it('shows no photo after a failed load, and loads again only on a retry', async () => {
    const { load, show, holder } = setup(vi.fn(async (path: string) => `blob:${path}`).mockRejectedValueOnce(new Error('offline')))
    holder.open('a.jpg')
    await settle()
    expect(show).toHaveBeenLastCalledWith(null)
    holder.open('a.jpg')
    expect(load).toHaveBeenCalledTimes(1)
    holder.retry()
    await settle()
    expect(show).toHaveBeenLastCalledWith('blob:a.jpg')
  })
})
