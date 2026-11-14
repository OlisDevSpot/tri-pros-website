'use client'

import type { ReactNode } from 'react'
import type { AreaGroupId, ControlsSection, FactsTab, HomeSystemId, SystemsPick, TradeSceneInputs } from '@/features/trade-scenes/types'

import { createContext, use, useMemo, useState } from 'react'

import { LEAVE_LOOK_INSIDE } from '@/features/trade-scenes/constants/scene-controls'
import { SceneTapClaimProvider } from '@/features/trade-scenes/contexts/scene-tap-claim-context'
import { flipView, pressChip, pressPick, pressSection } from '@/features/trade-scenes/lib/controls-press'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

type RailGroup = Exclude<AreaGroupId, 'interior'>

interface SceneControlsValue {
  open: ControlsSection | null
  factsTab: FactsTab
  query: string
  picked: SystemsPick
  // The Areas rail's group. Interior holds nothing yet, so it is never chosen.
  group: RailGroup
  // Bumps each time the toast should play again.
  toast: number
  openSection: (section: ControlsSection) => void
  close: () => void
  flip: () => void
  pickSystem: (pick: SystemsPick) => void
  // A pin on the house: its system's rail chip, and the pins go with the pick.
  pickFromPin: (system: HomeSystemId) => void
  setQuery: (query: string) => void
  setFactsTab: (tab: FactsTab) => void
  setGroup: (group: RailGroup) => void
}

const SceneControlsContext = createContext<SceneControlsValue | null>(null)

// The open section alone, for what only steps aside for one: the whole value changes with every key typed in Modify.
const ControlsOpenContext = createContext<ControlsSection | null | undefined>(undefined)

interface SceneControlsProviderProps {
  children: ReactNode
}

// UI state only. The picked system is the store's cameraFocus, which the camera rig already reads; Year built holds no
// camera view, so it is held here.
export function SceneControlsProvider({ children }: SceneControlsProviderProps) {
  const [open, setOpen] = useState<ControlsSection | null>(null)
  const [factsTab, setFactsTab] = useState<FactsTab>('main')
  const [query, setQuery] = useState('')
  const [yearBuilt, setYearBuilt] = useState(false)
  const [toast, setToast] = useState(0)
  const [group, setGroupState] = useState<RailGroup>('exterior')
  const cameraFocus = useSceneInputs((state: TradeSceneInputs) => state.cameraFocus)
  const store = useSceneInputsApi<TradeSceneInputs>()
  const picked: SystemsPick = yearBuilt ? 'year-built' : cameraFocus

  const value = useMemo<SceneControlsValue>(() => {
    const now = () => ({ open, picked, view: store.getState().view })
    const apply = (next: ReturnType<typeof pressSection>, also: Partial<TradeSceneInputs> = {}) => {
      setOpen(next.open)
      setYearBuilt(next.picked === 'year-built')
      // A system or Year built is on the Exterior group, wherever it was picked from: a pin, a key.
      if (next.picked !== null) {
        setGroupState('exterior')
      }
      // One write, so the camera's glide and the side shown start on the same frame. Up close is a step into the system in
      // the card, so letting that system go, for another or for none, comes back out of it.
      const { lookInside, cameraFocus: held } = store.getState()
      const cameraFocus = next.picked === 'year-built' ? null : next.picked
      store.setState({ view: next.view, cameraFocus, ...(lookInside && cameraFocus !== held ? LEAVE_LOOK_INSIDE : {}), ...also })
      if (next.toast) {
        setToast(count => count + 1)
      }
    }
    return {
      open,
      factsTab,
      query,
      picked,
      group,
      toast,
      openSection: section => apply(pressSection(now(), section)),
      close: () => apply({ ...now(), open: null, picked: null, toast: false }),
      flip: () => apply(flipView(now())),
      pickSystem: next => apply(pressPick(now(), next)),
      pickFromPin: system => apply(pressChip(now(), system), { tappedSpot: null }),
      setQuery,
      setFactsTab,
      // The Lot group's yards are no camera view, so the picked system goes.
      setGroup: (next) => {
        setGroupState(next)
        if (next === 'lot') {
          apply(pressPick(now(), null))
        }
      },
    }
  }, [open, factsTab, query, picked, group, toast, store])

  return (
    <SceneControlsContext value={value}>
      <ControlsOpenContext value={open}>
        {/* Here, above both the canvas whose house taps claim and the controls whose tap-away reads the claim. */}
        <SceneTapClaimProvider>{children}</SceneTapClaimProvider>
      </ControlsOpenContext>
    </SceneControlsContext>
  )
}

export function useSceneControls(): SceneControlsValue {
  const value = use(SceneControlsContext)
  if (!value) {
    throw new Error('useSceneControls must be used inside a SceneControlsProvider')
  }
  return value
}

export function useControlsOpen(): ControlsSection | null {
  const open = use(ControlsOpenContext)
  if (open === undefined) {
    throw new Error('useControlsOpen must be used inside a SceneControlsProvider')
  }
  return open
}
