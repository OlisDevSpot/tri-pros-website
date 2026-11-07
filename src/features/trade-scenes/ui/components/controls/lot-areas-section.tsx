'use client'

import { useEffect } from 'react'

import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { useSceneControls } from '@/features/trade-scenes/contexts/scene-controls-context'
import { SystemCard } from '@/features/trade-scenes/ui/components/controls/system-card'

// The yard Areas holds on the Lot group, and its card. Leaving the group or Areas lets the yard and anything focused in it
// go, so the outline never outlives the card. Mounted only where the lot is data.
export function LotAreasSection() {
  const { group } = useSceneControls()
  const editor = useLayoutEditorApi()
  const yard = useLayoutEditor(state => state.yard)
  const onLot = group === 'lot'

  useEffect(() => {
    if (!onLot) {
      return
    }
    return () => editor.setState({ yard: null, selected: null })
  }, [onLot, editor])

  return onLot && yard !== null ? <SystemCard key={yard} focus={yard} /> : null
}
