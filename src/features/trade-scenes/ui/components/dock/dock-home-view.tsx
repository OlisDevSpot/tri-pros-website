'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { DOCK_COPY, HOME_VIEW_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_VIEW_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { HOME_VIEWS } from '@/features/trade-scenes/constants/scene-controls'
import { DOCK_BUTTON_CLASS, DOCK_SIZES } from '@/features/trade-scenes/constants/scene-dock'
import { SCENE_LAYOUT } from '@/features/trade-scenes/constants/scene-layout'
import { SCENE_SHORTCUT_KEYS } from '@/features/trade-scenes/constants/scene-shortcuts'
import { DockTray } from '@/features/trade-scenes/ui/components/dock/dock-tray'
import { Keycap } from '@/features/trade-scenes/ui/components/keycap'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

const VIEW_KEY = SCENE_SHORTCUT_KEYS.homeView

interface DockHomeViewProps {
  // On the shortest stages the two wait in a tray beside one button, after the weather has folded.
  folded: boolean
}

export function DockHomeView({ folded }: DockHomeViewProps) {
  const homeView = useSceneInputs((state: TradeSceneInputs) => state.homeView)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const currentId = useId()

  const buttons = (onPicked?: () => void) => HOME_VIEWS.map((view) => {
    const Icon = HOME_VIEW_ICONS[view]
    const pressed = view === homeView
    return (
      <button
        key={view}
        type="button"
        aria-pressed={pressed}
        // The key flips between the two, so it activates, and its cap sits on, only the one it would switch to.
        aria-keyshortcuts={pressed ? undefined : VIEW_KEY}
        onClick={() => {
          inputs.setState({ homeView: view })
          onPicked?.()
        }}
        style={DOCK_SIZES.tile}
        className={DOCK_BUTTON_CLASS}
      >
        <Icon aria-hidden className="size-4.5" />
        {HOME_VIEW_LABELS[view]}
        {!pressed && <Keycap keyLabel={VIEW_KEY.toUpperCase()} />}
      </button>
    )
  })

  if (!folded) {
    return <div role="group" aria-label={DOCK_COPY.homeView} style={{ gap: SCENE_LAYOUT.dock.spacing }} className="grid">{buttons()}</div>
  }

  const Current = HOME_VIEW_ICONS[homeView]
  return (
    <DockTray
      label={DOCK_COPY.homeView}
      opener={props => (
        <>
          {/* The key flips the view without opening the tray, so the cap is a hint and the button claims no key. */}
          <button type="button" {...props} aria-describedby={currentId} style={DOCK_SIZES.tile} className={DOCK_BUTTON_CLASS}>
            <Current aria-hidden className="size-4.5" />
            {DOCK_COPY.homeView}
            <Keycap keyLabel={VIEW_KEY.toUpperCase()} />
          </button>
          <span id={currentId} className="sr-only">{HOME_VIEW_LABELS[homeView]}</span>
        </>
      )}
    >
      {buttons}
    </DockTray>
  )
}
