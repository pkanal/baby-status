type EmojiProps = {
  /** One emoji. It is decoration, so screen readers skip it. */
  children: string
}

/** A big decorative emoji, for example 👋 on a welcome card. */
export function Emoji({ children }: EmojiProps) {
  return (
    <p className="text-5xl" aria-hidden="true">
      {children}
    </p>
  )
}
