'use client'

import type { ReactNode } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'

import { ASSEMBLY_SCREENS } from '@/features/trade-scenes/constants/assembly-screens'
import { PANEL_SCROLL_CLASS } from '@/features/trade-scenes/constants/panel-layout'
import { BackToHomeButton } from '@/features/trade-scenes/ui/components/back-to-home-button'
import { AssemblyScreenBlock } from '@/features/trade-scenes/ui/components/panel/assembly-screen-block'
import { PanelHeader } from '@/features/trade-scenes/ui/components/panel/panel-header'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { cn } from '@/shared/lib/utils'

interface AssemblyScreenProps {
  zoom: AssemblyId
  headerAction?: ReactNode
}

export function AssemblyScreen({ zoom, headerAction }: AssemblyScreenProps) {
  const store = useSceneInputsApi<TradeSceneInputs>()
  const blocks = ASSEMBLY_SCREENS[zoom] ?? []
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-6">
      {/* The way back and the fold share the top row, so the heading below keeps the panel's full width. */}
      <div className="flex items-start justify-between gap-3">
        {/* The next zoom opens closed and unemphasised, wherever this one was left. */}
        <BackToHomeButton onBack={() => store.setState({ zoom: null, peel: 0, emphasizedPart: null })} />
        {headerAction}
      </div>
      <PanelHeader />
      <div className={cn(PANEL_SCROLL_CLASS, '-mt-3 grid content-start gap-6')}>
        {/* An assembly's blocks are a fixed ordered list, so position identifies one even when a later screen repeats a kind. */}
        {blocks.map((block, index) => (
          // eslint-disable-next-line react/no-array-index-key
          <AssemblyScreenBlock key={index} block={block} zoom={zoom} />
        ))}
      </div>
    </div>
  )
}
