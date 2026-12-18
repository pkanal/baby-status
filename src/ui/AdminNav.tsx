import { cva } from 'class-variance-authority'
import { Tag } from './Tag'

const item = cva(
  'flex h-tap items-center justify-center rounded-base border-2 px-1 text-center text-sm leading-tight font-heading focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
  {
    variants: {
      state: {
        active: 'border-border bg-main text-main-foreground underline underline-offset-4',
        other: 'border-transparent',
      },
    },
  },
)

type AdminNavProps = {
  pageName: string
  /** The signed-in person's name. */
  you: string
  /** Each `href` comes from src/app/routes.ts. */
  items: { label: string; href: string }[]
  /** The `href` of the current item. */
  active: string
}

/** "{pageName} admin", "You: {you}", and the admin menu. The current item is not marked by color alone. */
export function AdminNav({ pageName, you, items, active }: AdminNavProps) {
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* The admin screens' main heading. People has no other title. */}
        <h1 className="text-lg font-heading">{pageName} admin</h1>
        <Tag>You: {you}</Tag>
      </div>
      <nav
        aria-label="Admin menu"
        className="grid auto-cols-fr grid-flow-col gap-1 rounded-base border-2 border-border bg-secondary-background p-1"
      >
        {items.map(({ label, href }) => (
          <a
            key={href}
            href={href}
            aria-current={href === active ? 'page' : undefined}
            className={item({ state: href === active ? 'active' : 'other' })}
          >
            {label}
          </a>
        ))}
      </nav>
    </div>
  )
}
