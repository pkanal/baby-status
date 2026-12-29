import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./auth', () => ({ accessToken: vi.fn(async () => null) }))
vi.mock('@/lib/track', () => ({ track: vi.fn() }))

const { rpc, AppError, codeFromReply } = await import('./rpc')
const { track } = await import('@/lib/track')

const reply = (status: number, body: unknown) =>
  new Response(body === undefined ? '' : JSON.stringify(body), { status })

describe('rpc', () => {
  beforeEach(() => vi.stubGlobal('fetch', vi.fn()))
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('posts to /rest/v1/rpc/<name> and returns the reply', async () => {
    vi.mocked(fetch).mockResolvedValue(reply(200, 'ok'))
    await expect(rpc('ping')).resolves.toBe('ok')
    const [address, init] = vi.mocked(fetch).mock.calls[0] ?? []
    expect(address instanceof Request ? address.url : String(address)).toMatch(/\/rest\/v1\/rpc\/ping$/)
    expect(init?.method).toBe('POST')
    expect(track).not.toHaveBeenCalled()
  })

  it('turns a failed fetch into a network AppError', async () => {
    vi.mocked(fetch).mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(rpc('ping')).rejects.toMatchObject({ code: 'network' })
    expect(track).toHaveBeenCalledWith('rpc_error', expect.objectContaining({ rpc: 'ping', error_code: 'network' }))
  })

  it('keeps a known code that SQL raised, with no telemetry', async () => {
    vi.mocked(fetch).mockResolvedValue(reply(400, { code: 'P0001', message: 'network' }))
    await expect(rpc('ping')).rejects.toBeInstanceOf(AppError)
    expect(track).not.toHaveBeenCalled()
  })

  it('reports an unknown code as unknown', async () => {
    vi.mocked(fetch).mockResolvedValue(reply(400, { message: 'boom' }))
    await expect(rpc('ping')).rejects.toMatchObject({ code: 'unknown' })
    expect(track).toHaveBeenCalledWith('rpc_error', expect.objectContaining({ error_code: 'unknown_code' }))
  })

  it('reports an empty error reply as http', async () => {
    vi.mocked(fetch).mockResolvedValue(reply(502, undefined))
    await expect(rpc('ping')).rejects.toMatchObject({ code: 'unknown' })
    expect(track).toHaveBeenCalledWith('rpc_error', expect.objectContaining({ error_code: 'http' }))
  })

  it('reports an empty success reply as bad_reply', async () => {
    vi.mocked(fetch).mockResolvedValue(reply(200, undefined))
    await expect(rpc('ping')).rejects.toMatchObject({ code: 'unknown' })
    expect(track).toHaveBeenCalledWith('rpc_error', expect.objectContaining({ error_code: 'bad_reply' }))
  })

  it('accepts null for the path of the old photo, but not another type', async () => {
    vi.mocked(fetch).mockImplementationOnce(async () => reply(200, null)).mockImplementationOnce(async () => reply(200, 7))
    await expect(rpc('remove_photo')).resolves.toBeNull()
    await expect(rpc('remove_photo')).rejects.toMatchObject({ code: 'unknown' })
  })

  it('reports a reply of the wrong type as bad_reply', async () => {
    vi.mocked(fetch).mockResolvedValue(reply(200, { not: 'a string' }))
    await expect(rpc('ping')).rejects.toMatchObject({ code: 'unknown' })
    expect(track).toHaveBeenCalledWith('rpc_error', expect.objectContaining({ error_code: 'bad_reply' }))
  })
})

describe('codeFromReply', () => {
  it('reads only known codes', () => {
    expect(codeFromReply({ message: 'network' })).toBe('network')
    expect(codeFromReply({ message: 'nope' })).toBeNull()
    expect(codeFromReply(null)).toBeNull()
    expect(codeFromReply('text')).toBeNull()
  })
})
