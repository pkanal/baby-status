import { usePhoto } from '@/features/usePhoto'
import { BabyPhoto } from '@/ui'

type BirthPhotoProps = {
  /** The path of the photo in the bucket. */
  path: string
  /** What the photo shows. A screen reader reads it out. */
  alt: string
}

/**
 * The birth photo under the stage card, or nothing after a failed load. Status loads it with
 * lazy(), so a page with no photo never downloads the photo code (F46).
 */
export function BirthPhoto({ path, alt }: BirthPhotoProps) {
  const url = usePhoto(path)
  return url === null ? null : <BabyPhoto src={url} alt={alt} size="lg" />
}
