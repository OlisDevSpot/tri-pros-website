'use client'

import type { RefObject } from 'react'
import type { SceneShortcutKey } from '@/features/trade-scenes/constants/scene-shortcuts'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useEffect } from 'react'
import { flushSync } from 'react-dom'

import { LEAVE_CLOSE_UP } from '@/features/trade-scenes/constants/scene-controls'
import { SCENE_SHORTCUTS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { usePanelTabs } from '@/features/trade-scenes/contexts/panel-tabs-context'
import { useSceneLoadApi } from '@/features/trade-scenes/contexts/scene-load-context'
import { useKeysInUse } from '@/features/trade-scenes/hooks/use-keys-in-use'
import { usePanelCollapsed } from '@/features/trade-scenes/hooks/use-panel-collapsed'
import { foldFocusTarget, unfoldFocusTarget } from '@/features/trade-scenes/ui/lib/panel-fold-focus'
import { useSceneCameraApi } from '@/shared/components/scene/contexts/scene-camera-context'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { recenterCamera } from '@/shared/components/scene/lib/create-scene-camera'
import { isUnclaimedKey } from '@/shared/lib/is-unclaimed-key'

function isShortcutKey(key: string): key is SceneShortcutKey {
  return Object.hasOwn(SCENE_SHORTCUTS, key)
}

// On `window` in the bubble phase, as the meeting flow's keys are: a key React or Radix already used arrives prevented,
// and a tap on the canvas leaves focus on `body`, which the guard takes as the stage's.
export function useSceneShortcuts(stageRef: RefObject<HTMLElement | null>, openSheet: () => void): void {
  const { pressBuild } = usePanelTabs()
  const store = useSceneInputsApi<TradeSceneInputs>()
  const cameraStore = useSceneCameraApi()
  const loadStore = useSceneLoadApi()
  const [collapsed, setCollapsed] = usePanelCollapsed()
  const [, markInUse] = useKeysInUse()

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      // `inert` on the stage does not reach a listener on `window`.
      if (loadStore.getState().phase !== 'live') {
        return
      }
      // A held key repeats: Thermal and the fold would flap with it.
      if (!isUnclaimedKey(event, stageRef.current) || event.repeat) {
        return
      }
      const key = event.key.toLowerCase()
      if (!isShortcutKey(key)) {
        return
      }
      const state = store.getState()
      const action = SCENE_SHORTCUTS[key]
      // Escape only means something up close; elsewhere it is left to whatever else listens for it.
      if (action === 'wholeHome' && state.zoom === null) {
        return
      }
      // With the camera on its framing there is nothing to go back to, so a press is no sign the rep uses keys.
      if (action === 'recenter' && !cameraStore.getState().moved) {
        return
      }
      event.preventDefault()
      markInUse()
      switch (action) {
        case 'homeView':
          store.setState({ homeView: state.homeView === 'complete' ? 'partly-open' : 'complete' })
          return
        case 'thermal':
          store.setState({ thermalCamera: !state.thermalCamera })
          return
        case 'build': {
          const held = document.activeElement
          // eslint-disable-next-line react-dom/no-flush-sync -- the tab set going inert is known only once this write renders
          flushSync(() => pressBuild(state.view === 'existing' ? 'proposed' : 'existing'))
          // Focus on a tab of the set this write made inert, or on a control of the tab it took off the card, goes to the
          // tab now open, as unfolding the card sends it.
          if (held instanceof HTMLElement && (held.closest('[inert]') || !held.isConnected)) {
            unfoldFocusTarget(stageRef.current)?.focus()
          }
          return
        }
        case 'panel': {
          const held = document.activeElement
          // eslint-disable-next-line react-dom/no-flush-sync -- the side going inert is known only once this write renders
          flushSync(() => setCollapsed(!collapsed))
          // Focus leaves only the side this write made inert, for the target a tap on the fold or the knob gives it;
          // focus anywhere else on the stage stays put.
          if (held instanceof HTMLElement && held.closest('[inert]')) {
            const stage = stageRef.current
            ;(collapsed ? unfoldFocusTarget(stage) : foldFocusTarget(stage))?.focus()
          }
          return
        }
        case 'wholeHome': {
          const held = document.activeElement
          // eslint-disable-next-line react-dom/no-flush-sync -- the close-up's controls leave only once this write renders
          flushSync(() => store.setState(LEAVE_CLOSE_UP))
          // Focus on a control of the close-up went with it, so it goes to the tab now open, as unfolding the card sends it.
          if (held instanceof HTMLElement && !held.isConnected) {
            unfoldFocusTarget(stageRef.current)?.focus()
          }
          return
        }
        case 'recenter':
          recenterCamera(cameraStore)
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
  }, [stageRef, openSheet, pressBuild, store, cameraStore, loadStore, collapsed, setCollapsed, markInUse])
}
