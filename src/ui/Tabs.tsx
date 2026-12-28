import { useId } from 'react'
import { Tabs as BaseTabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Emoji } from './Emoji'

type TabsProps<T extends string> = {
  /** Shows above the tabs, and names them for screen readers. For example "Show". */
  label: string
  items: { label: string; value: T }[]
  /** The `value` of the current tab. */
  value: T
  onChange: (value: T) => void
}

/** A row of filter tabs with equal widths. The current tab has a check mark, so color is not alone. */
export function Tabs<T extends string>({ label, items, value, onChange }: TabsProps<T>) {
  const id = useId()
  return (
    <div className="flex flex-col gap-2">
      <p id={id} className="text-lg">
        {label}
      </p>
      <BaseTabs value={value} onValueChange={(next: T) => onChange(next)}>
        <TabsList aria-labelledby={id} className="grid h-auto w-full auto-cols-fr grid-flow-col">
          {items.map((item) => (
            <TabsTrigger key={item.value} value={item.value} className="min-h-tap text-base whitespace-normal">
              {item.value === value && <Emoji>✓</Emoji>}
              {item.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </BaseTabs>
    </div>
  )
}
