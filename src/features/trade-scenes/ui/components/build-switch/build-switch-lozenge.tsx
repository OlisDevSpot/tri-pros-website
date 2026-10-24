'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { motion, useMotionTemplate } from 'motion/react'

import { useGlide } from '@/features/trade-scenes/hooks/use-glide'

interface BuildSwitchLozengeProps {
  view: TradeSceneInputs['view']
  // The open tab's run across the bar; null up close, where no tab is open and the lozenge fades where it stands.
  span: { from: number, to: number } | null
  barWidth: number
}

export function BuildSwitchLozenge({ view, span, barWidth }: BuildSwitchLozengeProps) {
  const left = useGlide(span && span.from)
  const right = useGlide(span && barWidth - span.to)
  const shown = useGlide(span ? 1 : 0)
  const proposed = useGlide(view === 'proposed' ? 1 : 0)
  const clipPath = useMotionTemplate`inset(0px ${right}px 0px ${left}px round 999px)`
  return (
    // A box shadow would fall outside the clip, so the shadow is drawn off the clipped shape. The token works as a
    // drop-shadow only because the stage is always `.dark`: the light scheme's --shadow-xs carries a spread, which
    // drop-shadow() rejects.
    <motion.span aria-hidden className="absolute inset-x-0 inset-y-2.25 drop-shadow-(--shadow-xs)" style={{ opacity: shown }}>
      <motion.span className="absolute inset-0 bg-tab-active" style={{ clipPath }} />
      <motion.span className="absolute inset-0 bg-primary" style={{ clipPath, opacity: proposed }} />
    </motion.span>
  )
}
