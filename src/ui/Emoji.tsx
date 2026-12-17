import { cva } from 'class-variance-authority'

const emoji = cva('', {
  variants: {
    size: { inline: '', lg: 'block text-5xl', xl: 'block text-6xl' },
  },
  defaultVariants: { size: 'inline' },
})

type EmojiProps = {
  /** One emoji. It is decoration, so screen readers skip it. */
  children: string
  /** `inline` sits in a line of text or a button. `lg` and `xl` stand on their own line. */
  size?: 'inline' | 'lg' | 'xl'
}

/** An emoji that screen readers skip. Every emoji in the parts goes through this part (F49). */
export function Emoji({ children, size }: EmojiProps) {
  return (
    <span className={emoji({ size })} aria-hidden="true">
      {children}
    </span>
  )
}
