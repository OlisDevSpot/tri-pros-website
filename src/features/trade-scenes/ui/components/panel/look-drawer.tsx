'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { PaletteIcon } from 'lucide-react'
import { useRef, useState } from 'react'

import { LOOK_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { RIBBON_STYLE_LABELS } from '@/features/trade-scenes/constants/look-dev-options'
import { DOCK_SIZES } from '@/features/trade-scenes/constants/scene-dock'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { RIBBON_STYLES } from '@/shared/components/scene/constants/ribbon-styles'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/shared/components/ui/sheet'

export function LookDrawer() {
  const ribbonStyle = useSceneInputs((state: TradeSceneInputs) => state.look.ribbonStyle)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const triggerRef = useRef<HTMLButtonElement>(null)
  const [dockClear, setDockClear] = useState(0)

  // The drawer stops short of the dock, so its own button stays in reach to close it again.
  function measureDock(open: boolean) {
    const strip = triggerRef.current?.closest('[data-dock-strip]')
    if (open && strip) {
      setDockClear(window.innerWidth - strip.getBoundingClientRect().left + SCENE_LAYOUT.dock.gap)
    }
  }

  return (
    // Not modal: the owner judges each style on the scene itself, so nothing dims it while the drawer is open.
    <Sheet modal={false} onOpenChange={measureDock}>
      <SheetTrigger asChild>
        <Button ref={triggerRef} variant="outline" size="icon" aria-label={LOOK_COPY.trigger} style={DOCK_SIZES.look}>
          <PaletteIcon aria-hidden />
        </Button>
      </SheetTrigger>
      {/* Scoped dark like the stage it opens over, since the portal leaves the stage's scope. It stays open through a touch
          outside it: the owner drags the scene to judge a style with the drawer still open. */}
      <SheetContent style={{ right: dockClear }} className="dark text-foreground" onInteractOutside={event => event.preventDefault()}>
        <SheetHeader>
          <SheetTitle>{LOOK_COPY.title}</SheetTitle>
          <SheetDescription>{LOOK_COPY.description}</SheetDescription>
        </SheetHeader>
        <div className="px-4">
          <SegmentedField label={LOOK_COPY.ribbonStyle} value={ribbonStyle} options={RIBBON_STYLES} labels={RIBBON_STYLE_LABELS} onChange={next => inputs.setState(state => ({ look: { ...state.look, ribbonStyle: next } }))} />
        </div>
      </SheetContent>
    </Sheet>
  )
}
