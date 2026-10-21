'use client'

import type { ReactNode } from 'react'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'

import { ASSEMBLY_SCREENS } from '@/features/trade-scenes/constants/assembly-screens'
import { BackToHomeButton } from '@/features/trade-scenes/ui/components/back-to-home-button'
import { AssemblyScreenBlock } from '@/features/trade-scenes/ui/components/panel/assembly-screen-block'
import { PanelHeader } from '@/features/trade-scenes/ui/components/panel/panel-header'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

interface AssemblyScreenProps {
  zoom: AssemblyId
  headerAction?: ReactNode
}

export function AssemblyScreen({ zoom, headerAction }: AssemblyScreenProps) {
  const store = useSceneInputsApi<TradeSceneInputs>()
  const blocks = ASSEMBLY_SCREENS[zoom] ?? []
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <div className="flex">
        {/* The next zoom opens closed and unemphasised, wherever this one was left. */}
        <BackToHomeButton onBack={() => store.setState({ zoom: null, peel: 0, emphasizedPart: null })} />
      </div>
      <PanelHeader action={headerAction} />
      <div className="-mx-5 grid min-h-0 content-start gap-4 overflow-y-auto px-5 pb-2">
        {blocks.map(block => <AssemblyScreenBlock key={block.kind} block={block} zoom={zoom} />)}
      </div>
    </div>
  )
}
