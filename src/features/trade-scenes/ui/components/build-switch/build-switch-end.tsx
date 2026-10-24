'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { BUILD_SWITCH_COPY, SCENE_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { BUILD_END_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { cn } from '@/shared/lib/utils'

interface BuildSwitchEndProps {
  build: TradeSceneInputs['view']
  pressed: boolean
  compact: boolean
  onPress: () => void
}

export function BuildSwitchEnd({ build, pressed, compact, onPress }: BuildSwitchEndProps) {
  const Icon = BUILD_END_ICONS[build]
  return (
    <button
      type="button"
      data-build-end={build}
      aria-pressed={pressed}
      onClick={onPress}
      className={cn(
        // The 38 px end reaches a 44 px hit area past the bar's padding.
        'relative inline-flex h-9.5 shrink-0 items-center gap-1.5 rounded-full font-sans text-sm leading-none font-semibold whitespace-nowrap text-muted-foreground outline-none after:absolute after:inset-x-0 after:-inset-y-0.75 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:text-foreground',
        compact ? 'px-3' : 'px-3.5',
        build === 'proposed' && 'aria-pressed:text-(--presentation-accent)',
      )}
    >
      {Icon && <Icon aria-hidden className="size-3.75" />}
      {compact ? BUILD_SWITCH_COPY.compact[build] : SCENE_VIEW_LABELS[build]}
    </button>
  )
}
