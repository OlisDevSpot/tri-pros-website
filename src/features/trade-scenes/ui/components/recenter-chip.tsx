'use client'

import { LocateFixedIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { useLayoutEffect, useRef } from 'react'

import { SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { keycapLabel } from '@/features/trade-scenes/lib/keycap-label'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { unfoldFocusTarget } from '@/features/trade-scenes/ui/lib/panel-fold-focus'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { useSceneCamera, useSceneCameraApi } from '@/shared/components/scene/contexts/scene-camera-context'
import { recenterCamera } from '@/shared/components/scene/lib/create-scene-camera'
import { Button } from '@/shared/components/ui/button'

// Centred at the bottom of the scene the card and dock leave uncovered, gliding with a fold as the card does. It stays
// mounted so it can leave as it came; while hidden it is out of the tab order and the accessibility tree.
export function RecenterChip() {
  const { area, shape } = useSceneVisibleArea()
  const moved = useSceneCamera(state => state.moved)
  const camera = useSceneCameraApi()
  const reduceMotion = useReducedMotion()
  const { recenter } = SCENE_LAYOUT
  // Over a bottom card the dock ends above the chip's line, so only beside the scene does it narrow the span.
  const centred = (area.left - (shape === 'portrait' ? 0 : area.right)) / 2
  const above = shape === 'portrait' ? recenter.overBottomCard : recenter.besideCard
  const rise = reduceMotion ? 0 : 8
  const button = useRef<HTMLButtonElement>(null)
  // Hiding makes the chip inert under its own focus, which would drop a keyboard user to body; the build switch beside it
  // keeps their place, as a fold sends it.
  useLayoutEffect(() => {
    const held = button.current
    if (!moved && held && held === document.activeElement) {
      unfoldFocusTarget(held.closest('[data-stage]'))?.focus()
    }
  }, [moved])
  return (
    <motion.div
      initial={false}
      animate={{ x: centred, y: -area.bottom }}
      transition={reduceMotion ? { duration: 0 } : SCENE_MOTION.transition}
      style={{ bottom: above }}
      className="pointer-events-none absolute left-1/2 z-10 -translate-x-1/2"
    >
      <motion.div
        inert={!moved}
        aria-hidden={!moved || undefined}
        initial={false}
        animate={moved ? { opacity: 1, y: 0 } : { opacity: 0, y: rise }}
        transition={SCENE_MOTION.transition}
        className={moved ? 'pointer-events-auto' : undefined}
      >
        <Button
          ref={button}
          variant="outline"
          className="relative min-h-11 rounded-full shadow-lg"
          aria-keyshortcuts={SCENE_SHORTCUT_KEYS.recenter}
          onClick={() => recenterCamera(camera)}
        >
          <LocateFixedIcon aria-hidden />
          {SCENE_COPY.recenter}
          {/* Raised off the pill's curve, so the cap never sits on the label. */}
          <Keycap keyLabel={keycapLabel(SCENE_SHORTCUT_KEYS.recenter)} className="-top-2 -right-2" />
        </Button>
      </motion.div>
    </motion.div>
  )
}
