'use client'

import type { WeatherSky } from '@/features/trade-scenes/types'

import dynamic from 'next/dynamic'
import { useQueryState } from 'nuqs'
import { useEffect, useMemo, useRef, useState } from 'react'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { HOME_SCENE_DEFAULTS } from '@/features/trade-scenes/constants/home-scene-defaults'
import { DEFAULT_LAYOUT } from '@/features/trade-scenes/constants/layout-fixtures'
import { PROPERTY_LAYOUT_LAB_COPY } from '@/features/trade-scenes/constants/property-layout-lab-copy'
import { LAYOUT_URL_MAX, propertyLayoutParser } from '@/features/trade-scenes/constants/property-layout-query-parsers'
import { LotSlotContext } from '@/features/trade-scenes/contexts/lot-slot-context'
import { ResolvedLayoutProvider } from '@/features/trade-scenes/contexts/resolved-layout-context'
import { encodePropertyLayout } from '@/features/trade-scenes/lib/layout-codec'
import { TradeSceneView } from '@/features/trade-scenes/ui/views/trade-scene-view'
import { createSceneInputs } from '@/shared/components/scene/lib/create-scene-inputs'
import { cn } from '@/shared/lib/utils'

// Through next/dynamic, as the canvas is, so the blueprint paper paints before three.js parses.
const LayoutLot = dynamic(() => import('@/features/trade-scenes/ui/components/layout-kit/layout-lot').then(m => m.LayoutLot), {
  ssr: false,
  loading: () => null,
})

// At module scope, so the slot keeps its identity and the home kit does not re-render on every lab render.
const lotSlot = (ground: WeatherSky['ground']) => <LayoutLot ground={ground} />

export function PropertyLayoutLabView() {
  const [fromUrl, setUrlLayout] = useQueryState('layout', propertyLayoutParser)
  // Seeded once from the link; after that the store leads and the URL follows it.
  const [store] = useState(() => createSceneInputs({ ...HOME_SCENE_DEFAULTS, layout: fromUrl ?? DEFAULT_LAYOUT }))
  const setUrl = useRef(setUrlLayout)
  useEffect(() => {
    setUrl.current = setUrlLayout
  }, [setUrlLayout])

  useEffect(() => store.subscribe((state, prev) => {
    if (state.layout === prev.layout) {
      return
    }
    if (encodePropertyLayout(state.layout).length <= LAYOUT_URL_MAX) {
      void setUrl.current(state.layout)
    }
  }), [store])

  // nuqs re-renders the hook's owner on every layout write, so the scene is built once per store and that render stops here.
  const scene = useMemo(() => (
    <ResolvedLayoutProvider store={store}>
      <LotSlotContext value={lotSlot}>
        <TradeSceneView inputs={store} />
      </LotSlotContext>
    </ResolvedLayoutProvider>
  ), [store])

  return (
    <>
      <div className="fixed top-4 left-4 z-20">
        <span className={cn(CONTROLS_CLASSES.tag, 'border-warning bg-warning/15 text-warning')}>{PROPERTY_LAYOUT_LAB_COPY.badge}</span>
      </div>
      {scene}
    </>
  )
}
