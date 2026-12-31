import type { ReactNode } from 'react'
import { factRows, type Details } from '@/features/babyFacts'
import { BabyStats, BigThree } from '@/ui'

type BabyFactsProps = {
  details: Details
  /** The baby's name, or the page name when the parents gave none. */
  name: string
}

/**
 * The name, the weight, the arrival and the signs under the photo. Status loads it with lazy(), so a
 * page with no details never downloads it (F46).
 */
export function BabyFacts({ details, name }: BabyFactsProps): ReactNode {
  return (
    <>
      <BabyStats rows={factRows(details)} />
      <BigThree name={name} signs={details} layout="tiles" />
    </>
  )
}
