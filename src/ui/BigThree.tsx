import { Emoji } from './Emoji'
import { Heading } from './Heading'
import { Panel } from './Panel'

const glyphs: Record<string, string | undefined> = {
  Aries: '♈', Taurus: '♉', Gemini: '♊', Cancer: '♋', Leo: '♌', Virgo: '♍',
  Libra: '♎', Scorpio: '♏', Sagittarius: '♐', Capricorn: '♑', Aquarius: '♒', Pisces: '♓',
}

const bodies = [
  { key: 'sun', label: 'Sun', emoji: '☀️' },
  { key: 'moon', label: 'Moon', emoji: '🌙' },
  { key: 'rising', label: 'Rising', emoji: '🌅' },
] as const

// Phones draw these glyphs as purple emoji. This character after the glyph asks for plain text.
const asText = '\uFE0E'

type BigThreeProps = {
  /** The baby's name, for the heading. */
  name: string
  /** English sign names. `null`, or a name that is no sign, is not shown. */
  signs: { sun: string | null; moon: string | null; rising: string | null }
  /** `tiles` is one card for each sign. `list` is a flat list that sits inside a `Panel`. */
  layout: 'tiles' | 'list'
  /** Replaces the heading "{name}'s big three". */
  title?: string
}

/** The sun, moon and rising signs. With no sign, it shows nothing. */
export function BigThree({ name, signs, layout, title }: BigThreeProps) {
  const shown = bodies.flatMap(({ key, ...body }) => {
    const sign = signs[key]
    const glyph = sign === null ? undefined : glyphs[sign]
    return glyph === undefined ? [] : [{ ...body, sign, glyph: glyph + asText }]
  })
  if (shown.length === 0) return null
  const heading = title ?? (shown.length === bodies.length ? `${name}'s big three` : `${name}'s signs`)
  if (layout === 'list') {
    return (
      <section className="flex flex-col gap-3">
        <Heading level="section">{heading}</Heading>
        <ul className="rounded-base border-2 border-border bg-background">
          {shown.map(({ label, emoji, sign, glyph }) => (
            <li key={label} className="flex min-h-12 items-center gap-4 border-b-2 border-border px-4 py-2 last:border-b-0">
              <Emoji>{emoji}</Emoji>
              <span className="w-7 shrink-0 text-2xl leading-none">
                <Emoji>{glyph}</Emoji>
              </span>
              <span className="text-lg font-heading">
                {label} in {sign}
              </span>
            </li>
          ))}
        </ul>
      </section>
    )
  }
  return (
    <section className="flex flex-col gap-3">
      <Heading level="section">
        <Emoji>✨</Emoji> {heading}
      </Heading>
      {/* Equal columns. A long sign name widens its own tile, and the tiles wrap on a narrow phone. */}
      <ul className="flex flex-wrap gap-2">
        {shown.map(({ label, emoji, sign, glyph }) => (
          <li key={label} className="grid flex-1">
            <Panel size="tile" gap="sm" align="center">
              <Emoji>{emoji}</Emoji>
              <p className="flex flex-col">
                <span className="text-4xl leading-none">
                  <Emoji>{glyph}</Emoji>
                </span>
                <span className="text-sm">{label}</span> <span className="text-base font-heading">in {sign}</span>
              </p>
            </Panel>
          </li>
        ))}
      </ul>
    </section>
  )
}
