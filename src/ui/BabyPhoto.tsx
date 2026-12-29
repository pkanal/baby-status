import { cva } from 'class-variance-authority'
import { Loading } from './Loading'

const photo = cva('block aspect-4/3', {
  variants: { size: { lg: 'w-full', sm: 'w-40' } },
})

type BabyPhotoProps = {
  /** The address of the photo. While it is empty, a loading box of the same size shows. */
  src: string
  /** What the photo shows, for a person who cannot see it. */
  alt: string
  /** `lg` is as wide as its container. `sm` is 160 px wide, for a form. */
  size: 'lg' | 'sm'
}

/** The baby photo in a 4 to 3 box. A photo with another shape is cut to fit, around its center. */
export function BabyPhoto({ src, alt, size }: BabyPhotoProps) {
  if (src === '') {
    return (
      <div className={photo({ size })}>
        <Loading variant="fill" label="Loading the photo" />
      </div>
    )
  }
  return <img src={src} alt={alt} className={photo({ size, className: 'rounded-base border-2 border-border object-cover shadow-shadow' })} />
}
