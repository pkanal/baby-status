import { describe, expect, it, vi } from 'vitest'

vi.mock('@/data/rpc', () => ({ rpc: vi.fn(async () => undefined), AppError: Error }))

const { addParent } = await import('@/data/api')
const { rpc } = await import('@/data/rpc')

describe('addParent', () => {
  // This test sits in features, because a new test file in src/data is a tooling path (P5).
  // Setup step 3 and the "Add a parent" dialog both add through useAddParent, which calls this.
  it('calls add_person with the parent role and no name', async () => {
    await addParent('riley@example.com')
    expect(rpc).toHaveBeenCalledWith('add_person', { name: '', email: 'riley@example.com', role: 'parent' })
  })
})
