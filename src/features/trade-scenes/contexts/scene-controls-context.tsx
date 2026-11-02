'use client'

import type { ReactNode } from 'react'
import type { ControlsSection, FactsTab, SystemsFocus, TradeSceneInputs } from '@/features/trade-scenes/types'

import { createContext, use, useMemo, useState } from 'react'

import { flipView, pressFocus, pressSection } from '@/features/trade-scenes/lib/controls-press'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

interface SceneControlsValue {
  open: ControlsSection | null
  factsTab: FactsTab
  query: string
  billsOpen: boolean
  focus: SystemsFocus
  // Bumps each time the toast should play again.
  toast: number
  openSection: (section: ControlsSection) => void
  close: () => void
  flip: () => void
  focusSystem: (focus: SystemsFocus) => void
  setQuery: (query: string) => void
  setFactsTab: (tab: FactsTab) => void
  toggleBills: () => void
}

const SceneControlsContext = createContext<SceneControlsValue | null>(null)

interface SceneControlsProviderProps {
  children: ReactNode
}

// UI state only. A system in focus is the store's cameraFocus, which the camera rig already reads; Year built holds no
// camera view, so it is held here.
export function SceneControlsProvider({ children }: SceneControlsProviderProps) {
  const [open, setOpen] = useState<ControlsSection | null>(null)
  const [factsTab, setFactsTab] = useState<FactsTab>('main')
  const [query, setQuery] = useState('')
  const [billsOpen, setBillsOpen] = useState(false)
  const [yearBuilt, setYearBuilt] = useState(false)
  const [toast, setToast] = useState(0)
  const cameraFocus = useSceneInputs((state: TradeSceneInputs) => state.cameraFocus)
  const store = useSceneInputsApi<TradeSceneInputs>()
  const focus: SystemsFocus = yearBuilt ? 'year-built' : cameraFocus

  const value = useMemo<SceneControlsValue>(() => {
    const now = () => ({ open, focus, view: store.getState().view })
    const apply = (next: ReturnType<typeof pressSection>) => {
      setOpen(next.open)
      setYearBuilt(next.focus === 'year-built')
      // One write, so the camera's glide and the side shown start on the same frame.
      store.setState({ view: next.view, cameraFocus: next.focus === 'year-built' ? null : next.focus })
      if (next.toast) {
        setToast(count => count + 1)
      }
    }
    return {
      open,
      factsTab,
      query,
      billsOpen,
      focus,
      toast,
      openSection: (section) => {
        setBillsOpen(false)
        apply(pressSection(now(), section))
      },
      close: () => apply({ ...now(), open: null, focus: null, toast: false }),
      flip: () => apply(flipView(now())),
      focusSystem: next => apply(pressFocus(now(), next)),
      setQuery,
      setFactsTab,
      toggleBills: () => setBillsOpen(current => !current),
    }
  }, [open, factsTab, query, billsOpen, focus, toast, store])

  return <SceneControlsContext value={value}>{children}</SceneControlsContext>
}

export function useSceneControls(): SceneControlsValue {
  const value = use(SceneControlsContext)
  if (!value) {
    throw new Error('useSceneControls must be used inside a SceneControlsProvider')
  }
  return value
}
