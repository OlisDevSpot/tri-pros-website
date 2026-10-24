'use client'

import type { RefObject } from 'react'
import type { SceneShortcutKey } from '@/features/trade-scenes/constants/scene-shortcuts'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useEffect } from 'react'

import { SCENE_SHORTCUTS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useKeysInUse } from '@/features/trade-scenes/hooks/use-keys-in-use'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { isUnclaimedKey } from '@/shared/lib/is-unclaimed-key'

function isShortcutKey(key: string): key is SceneShortcutKey {
  return Object.hasOwn(SCENE_SHORTCUTS, key)
}

// On `window` in the bubble phase, as the meeting flow's keys are: a key React or Radix already used arrives prevented,
// and a tap on the canvas leaves focus on `body`, which the guard takes as the stage's.
export function useSceneShortcuts(stageRef: RefObject<HTMLElement | null>, openSheet: () => void): void {
  const { pressBuild } = usePanelTabs()
  const store = useSceneInputsApi<TradeSceneInputs>()
  const [collapsed, setCollapsed] = usePanelCollapsed()
  const [, markInUse] = useKeysInUse()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // A held key repeats: Thermal and the fold would flap with it.
      if (!isUnclaimedKey(event, stageRef.current) || event.repeat) {
        return
      }
      const key = event.key.toLowerCase()
      if (!isShortcutKey(key)) {
        return
      }
      event.preventDefault()
      markInUse()
      const state = store.getState()
      const action = SCENE_SHORTCUTS[key]
      switch (action) {
        case 'homeView':
          store.setState({ homeView: state.homeView === 'complete' ? 'partly-open' : 'complete' })
          return
        case 'thermal':
          store.setState({ thermalCamera: !state.thermalCamera })
          return
        case 'build':
          pressBuild(state.view === 'existing' ? 'proposed' : 'existing')
          return
        case 'panel':
          setCollapsed(!collapsed)
          return
        case 'sheet':
          openSheet()
          return
        default:
          store.setState({ weather: action })
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [stageRef, openSheet, pressBuild, store, collapsed, setCollapsed, markInUse])
}
