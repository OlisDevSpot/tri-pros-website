'use client'

import { KeyboardIcon } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'

import { SHORTCUT_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { useOpenShortcutSheet } from '@/features/trade-scenes/contexts/shortcut-sheet-context'
import { useKeysInUse } from '@/features/trade-scenes/hooks/use-keys-in-use'
import { SCENE_MOTION } from '@/shared/components/scene/constants/scene-motion'
import { useMediaQuery } from '@/shared/hooks/use-media-query'

const { keysButton } = SCENE_LAYOUT

// The stage's bottom-right corner, or the corner just above a bottom card, gliding with the card's fold. A touch screen has
// no use for it until a key is pressed; the `?` key opens the sheet either way.
export function SceneKeysButton() {
  const { shape, area } = useSceneVisibleArea()
  const [keysInUse] = useKeysInUse()
  const finePointer = useMediaQuery('(pointer: fine)')
  const openSheet = useOpenShortcutSheet()
  const reduceMotion = useReducedMotion()
  if (!finePointer && !keysInUse) {
    return null
  }
  return (
    <motion.button
      type="button"
      aria-label={SHORTCUT_COPY.title}
      aria-keyshortcuts={SCENE_SHORTCUT_KEYS.sheet}
      title={SHORTCUT_COPY.title}
      onClick={openSheet}
      initial={false}
      animate={{ y: shape === 'portrait' ? -area.bottom : 0 }}
      transition={reduceMotion ? { duration: 0 } : SCENE_MOTION.transition}
      style={{ right: keysButton.gap, bottom: keysButton.gap, width: keysButton.size, height: keysButton.size }}
      className="absolute z-10 grid place-items-center rounded-[12px] border bg-card text-muted-foreground shadow-lg outline-none hover:bg-hover hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
    >
      <KeyboardIcon aria-hidden className="size-4.5" />
    </motion.button>
  )
}
