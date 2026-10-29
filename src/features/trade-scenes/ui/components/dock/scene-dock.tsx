'use client'

import { KeyboardIcon } from 'lucide-react'

import { SHORTCUT_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { DOCK_BUTTON_CLASS, DOCK_SIZES } from '@/features/trade-scenes/constants/scene-dock'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { useOpenShortcutSheet } from '@/features/trade-scenes/contexts/shortcut-sheet-context'
import { useKeysInUse } from '@/features/trade-scenes/hooks/use-keys-in-use'
import { dockHeightFor, dockLayoutFor } from '@/features/trade-scenes/lib/dock-layout-for'
import { DockHomeView } from '@/features/trade-scenes/ui/components/dock/dock-home-view'
import { DockThermal } from '@/features/trade-scenes/ui/components/dock/dock-thermal'
import { DockWeather } from '@/features/trade-scenes/ui/components/dock/dock-weather'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { LookDrawer } from '@/features/trade-scenes/ui/components/panel/look-drawer'
import { useMediaQuery } from '@/shared/hooks/use-media-query'
import { cn } from '@/shared/lib/utils'

const { buildSwitch, dock } = SCENE_LAYOUT
const BUILD_SWITCH_CLEAR = buildSwitch.top + buildSwitch.height + buildSwitch.clearance

export function SceneDock() {
  const { shape, stage } = useSceneVisibleArea()
  const [keysInUse] = useKeysInUse()
  const finePointer = useMediaQuery('(pointer: fine)')
  const openSheet = useOpenShortcutSheet()
  const portrait = shape === 'portrait'
  // A touch screen has no use for the sheet until a key is pressed. Beside the scene the fold still counts the button,
  // so a first key press never refolds the strip mid-presentation.
  const keysWanted = finePointer || keysInUse
  const layout = dockLayoutFor({ shape, stage, keysWanted: !portrait || keysWanted })
  const { fold } = layout
  const keysButton = layout.keysButton && keysWanted
  // Beside the scene the strip centres on the stage but never rises under the build switch, which a narrow stage can
  // push over it; over a bottom card its region already starts below the switch.
  const clear = portrait ? 0 : BUILD_SWITCH_CLEAR
  // A folded strip is a short column that reads as one without its dividers.
  const divider = fold === 'none' && <span aria-hidden style={DOCK_SIZES.divider} className="w-13 bg-border" />

  return (
    <div
      data-dock-strip
      data-fold={fold}
      // Safari grows an out-of-flow grid sized `h-fit` a step on every relayout, so the strip takes its known height.
      style={{ top: clear, bottom: clear, height: dockHeightFor(fold, keysButton), right: dock.gap, width: dock.width, padding: dock.padding, borderWidth: dock.border, gap: dock.spacing }}
      className="absolute my-auto grid content-start justify-items-center rounded-[14px] border bg-card shadow-lg"
    >
      <DockHomeView folded={fold === 'weatherAndView'} />
      <DockThermal />
      {divider}
      <DockWeather folded={fold !== 'none'} />
      {divider}
      {keysButton && (
        <button
          type="button"
          aria-label={SHORTCUT_COPY.title}
          aria-keyshortcuts={SCENE_SHORTCUT_KEYS.sheet}
          onClick={openSheet}
          style={DOCK_SIZES.keys}
          // The 40 px button reaches a 44 px hit area into the gaps either side.
          className={cn(DOCK_BUTTON_CLASS, 'after:absolute after:inset-x-0 after:-inset-y-0.5')}
        >
          <KeyboardIcon aria-hidden className="size-4.5" />
          <Keycap keyLabel={SCENE_SHORTCUT_KEYS.sheet} />
        </button>
      )}
      <LookDrawer />
    </div>
  )
}
