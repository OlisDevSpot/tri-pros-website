'use client'

import { KeyboardIcon } from 'lucide-react'

import { SHORTCUT_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { DOCK_BUTTON_CLASS } from '@/features/trade-scenes/constants/scene-dock'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { useOpenShortcutSheet } from '@/features/trade-scenes/contexts/shortcut-sheet-context'
import { useKeysInUse } from '@/features/trade-scenes/hooks/use-keys-in-use'
import { DockHomeView } from '@/features/trade-scenes/ui/components/dock/dock-home-view'
import { DockThermal } from '@/features/trade-scenes/ui/components/dock/dock-thermal'
import { DockWeather } from '@/features/trade-scenes/ui/components/dock/dock-weather'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { LookDrawer } from '@/features/trade-scenes/ui/components/panel/look-drawer'
import { cn } from '@/shared/lib/utils'

const { buildSwitch, dock } = SCENE_LAYOUT
const BUILD_SWITCH_CLEAR = buildSwitch.top + buildSwitch.height + buildSwitch.clearance

export function SceneDock() {
  const { shape } = useSceneVisibleArea()
  const [keysInUse] = useKeysInUse()
  const openSheet = useOpenShortcutSheet()
  const portrait = shape === 'portrait'
  // Beside the scene the strip centres on the stage but never rises under the build switch, which a narrow stage can
  // push over it; over a bottom card its region already starts below the switch.
  const inset = portrait ? 0 : BUILD_SWITCH_CLEAR
  // A phone's strip has only the room between the build switch and the card, and the folded strip reads as one column
  // without its dividers.
  const divider = !portrait && <span aria-hidden className="my-0.5 h-px w-13 bg-border" />

  return (
    <div style={{ top: inset, bottom: inset, right: dock.gap }} className="absolute my-auto grid h-fit justify-items-center gap-1.5 rounded-[14px] border bg-card p-1.5 shadow-lg">
      <DockHomeView />
      <DockThermal />
      {divider}
      <DockWeather folded={portrait} />
      {divider}
      <button
        type="button"
        aria-label={SHORTCUT_COPY.title}
        aria-keyshortcuts={SCENE_SHORTCUT_KEYS.sheet}
        onClick={openSheet}
        // A touch screen without keys has no use for the sheet until a key is pressed; the 40 px button reaches a 44 px
        // hit area into the gaps either side.
        className={cn(DOCK_BUTTON_CLASS, 'min-h-10 after:absolute after:inset-x-0 after:-inset-y-0.5', portrait && !keysInUse && 'hidden pointer-fine:grid')}
      >
        <KeyboardIcon aria-hidden className="size-4.5" />
        <Keycap keyLabel={SCENE_SHORTCUT_KEYS.sheet} />
      </button>
      <LookDrawer />
    </div>
  )
}
