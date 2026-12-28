import { createElement, type ComponentProps } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Tabs as BaseTabs } from '@/components/ui/tabs'
import { Tabs } from './Tabs'

// The node environment cannot tap a tab. So the test keeps the props that the part gives the base
// file, and calls onValueChange as the base file does after a tap.
const base = vi.hoisted((): { props: Record<string, unknown> } => ({ props: {} }))
vi.mock('@/components/ui/tabs', async (original) => {
  const file = await original<{ Tabs: typeof BaseTabs }>()
  return {
    ...file,
    Tabs: (props: ComponentProps<typeof BaseTabs>) => {
      base.props = { ...props }
      return createElement(file.Tabs, props)
    },
  }
})

const onChange = vi.fn()
const render = (value: string) =>
  renderToStaticMarkup(
    createElement(Tabs, {
      label: 'Show',
      items: [
        { label: 'All (120)', value: 'all' },
        { label: 'Hidden (2)', value: 'hidden' },
      ],
      value,
      onChange,
    }),
  )

beforeEach(() => onChange.mockClear())

test('a tap on a tab calls onChange with the tab value only', () => {
  render('all')
  const { onValueChange } = base.props
  if (typeof onValueChange !== 'function') throw new Error('Tabs gives the base file no onValueChange')
  onValueChange('hidden', { reason: 'none' })
  expect(onChange.mock.calls).toEqual([['hidden']])
})

test('only the current tab is selected and has the check mark', () => {
  const tabs = render('hidden').match(/<button.*?<\/button>/g) ?? []
  expect(tabs).toHaveLength(2)
  expect(tabs.map((tab) => tab.includes('aria-selected="true"'))).toEqual([false, true])
  expect(tabs.map((tab) => tab.includes('✓'))).toEqual([false, true])
})
