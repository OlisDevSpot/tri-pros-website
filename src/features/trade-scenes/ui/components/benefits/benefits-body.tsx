'use client'

import { AnimatePresence } from 'motion/react'

import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { useBenefits } from '@/features/trade-scenes/hooks/use-benefits'
import { FutureWhyPanel } from '@/features/trade-scenes/ui/components/benefits/future-why-panel'
import { TwoFuturesBand } from '@/features/trade-scenes/ui/components/benefits/two-futures-band'
import { cn } from '@/shared/lib/utils'

// The band keeps one height, so the matrix area under it never moves; the "?" opens over both. No z-index here: the
// panel must stack above the costs editor, which hangs from the head over this body.
export function BenefitsBody() {
  const { whyOpen } = useBenefits()
  const { shape } = useSceneVisibleArea()
  const portrait = shape === 'portrait'

  return (
    <div data-benefits-body className={cn('relative flex min-h-0 flex-1 flex-col', portrait ? 'gap-2 p-2.5' : 'gap-2.5 px-5.5 pt-3.5 pb-3.5')}>
      <TwoFuturesBand />
      <div data-benefits-matrix-area className="relative min-h-0 flex-1" />
      <AnimatePresence>
        {whyOpen && <FutureWhyPanel key="why" portrait={portrait} />}
      </AnimatePresence>
    </div>
  )
}
