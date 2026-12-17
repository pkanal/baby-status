import { afterEach, expect, test, vi } from 'vitest'
import { toast } from '@/components/ui/toast'
import { notify } from './notify'

afterEach(() => {
  vi.restoreAllMocks()
})

test('notify sends a title and a kind, as before', () => {
  const add = vi.spyOn(toast, 'add').mockReturnValue('1')
  notify('Saved')
  expect(add).toHaveBeenCalledWith({ title: 'Saved', description: undefined, type: 'success' })
})

test('notify sends a second line under the title', () => {
  const add = vi.spyOn(toast, 'add').mockReturnValue('1')
  notify('Stage moved', 'info', 'Everyone sees it now.')
  expect(add).toHaveBeenCalledWith({ title: 'Stage moved', description: 'Everyone sees it now.', type: 'info' })
})
