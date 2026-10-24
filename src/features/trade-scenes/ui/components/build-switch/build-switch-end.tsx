'use client'

import type { MotionValue } from 'motion/react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { motion } from 'motion/react'

import { BUILD_SWITCH_COPY, SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { BUILD_END_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { cn } from '@/shared/lib/utils'

interface BuildSwitchEndProps {
  build: TradeSceneInputs['view']
  pressed: boolean
  compact: boolean
  // Drawn in to the open set's edge when that set is narrower than the middle is laid out.
  x: MotionValue<number>
  onPress: () => void
}

export function BuildSwitchEnd({ build, pressed, compact, x, onPress }: BuildSwitchEndProps) {
  const Icon = BUILD_END_ICONS[build]
  return (
    <motion.button
      type="button"
      data-build-end={build}
      aria-pressed={pressed}
      aria-keyshortcuts={SCENE_SHORTCUT_KEYS.build}
      onClick={onPress}
      style={{ x }}
      className={cn(
        // The 38 px end reaches a 44 px hit area past the bar's padding.
        'relative inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-full font-sans text-sm leading-none font-semibold whitespace-nowrap text-muted-foreground outline-none after:absolute after:inset-x-0 after:-inset-y-0.75 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:text-foreground',
        compact ? 'px-3' : 'px-3.5',
        build === 'proposed' && 'aria-pressed:text-(--presentation-accent)',
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.75" />}
      {compact ? BUILD_SWITCH_COPY.compact[build] : SCENE_VIEW_LABELS[build]}
      {/* Raised into the bar's padding above the label, on the corner toward the middle: the outer corners round away
          under the bar's clip. */}
      <Keycap keyLabel={SCENE_SHORTCUT_KEYS.build.toUpperCase()} className={build === 'existing' ? '-top-1 right-0' : '-top-1 right-auto left-0'} />
    </motion.button>
  )
}
