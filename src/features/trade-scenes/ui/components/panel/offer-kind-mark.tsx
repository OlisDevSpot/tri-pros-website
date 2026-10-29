import type { OfferKind } from '@/shared/modules/construction/core/types'

import { OFFER_KIND_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'

interface OfferKindMarkProps {
  kind: OfferKind
}

export function OfferKindMark({ kind }: OfferKindMarkProps) {
  return (
    <span className={cn('inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-xs leading-tight font-bold whitespace-nowrap', kind === 'saves-energy' ? toneClasses('success').fill : 'bg-muted text-muted-foreground')}>
      {OFFER_KIND_LABELS[kind]}
    </span>
  )
}
