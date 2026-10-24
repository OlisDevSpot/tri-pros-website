'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { motion, useMotionTemplate } from 'motion/react'

import { useGlide } from '@/features/trade-scenes/hooks/use-glide'
import { BuildSwitchPill } from '@/features/trade-scenes/ui/components/build-switch/build-switch-pill'

interface BuildSwitchSpotlightProps {
  view: TradeSceneInputs['view']
  // Where the tint runs across the bar, and the bar's own width (the clip is measured from both sides).
  from: number
  to: number
  barWidth: number
}

// The build's tint is the proposed look laid over the existing one and faded in, so the two never show the scene
// through each other mid-change.
export function BuildSwitchSpotlight({ view, from, to, barWidth }: BuildSwitchSpotlightProps) {
  const left = useGlide(from)
  const right = useGlide(barWidth - to)
  const proposed = useGlide(view === 'proposed' ? 1 : 0)
  const clipPath = useMotionTemplate`inset(0px ${right}px 0px ${left}px round 999px)`
  return (
    <span aria-hidden className="absolute inset-x-0 inset-y-1.25">
      {/* Today is a track sunk into the bar, so its tabs read as one group and the open tab lifts out of it. */}
      <BuildSwitchPill clipPath={clipPath} edgeClassName="bg-control-border" fillClassName="bg-tab-track" />
      <motion.span className="absolute inset-0" style={{ opacity: proposed }}>
        {/* The accent edge is a wash over the fill, as an inset ring is. */}
        <BuildSwitchPill
          clipPath={clipPath}
          edgeClassName="bg-control-selected bg-linear-to-r from-(--presentation-accent)/35 to-(--presentation-accent)/35"
          fillClassName="bg-control-selected"
        />
      </motion.span>
    </span>
  )
}
