'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { DOCK_COPY, HOME_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_VIEW_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { HOME_VIEWS } from '@/features/trade-scenes/constants/scene-controls'
import { DOCK_BUTTON_CLASS } from '@/features/trade-scenes/constants/scene-dock'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

export function DockHomeView() {
  const homeView = useSceneInputs((state: TradeSceneInputs) => state.homeView)
  const inputs = useSceneInputsApi<TradeSceneInputs>()

  return (
    <div role="group" aria-label={DOCK_COPY.homeView} className="grid gap-1.5">
      {HOME_VIEWS.map((view) => {
        const Icon = HOME_VIEW_ICONS[view]
        const pressed = view === homeView
        return (
          <button
            key={view}
            type="button"
            aria-pressed={pressed}
            aria-keyshortcuts={SCENE_SHORTCUT_KEYS.homeView}
            onClick={() => inputs.setState({ homeView: view })}
            className={DOCK_BUTTON_CLASS}
          >
            <Icon aria-hidden className="size-4.5" />
            {HOME_VIEW_LABELS[view]}
            {/* The key flips between the two, so its cap sits on the one it would switch to. */}
            {!pressed && <Keycap keyLabel={SCENE_SHORTCUT_KEYS.homeView.toUpperCase()} />}
          </button>
        )
      })}
    </div>
  )
}
