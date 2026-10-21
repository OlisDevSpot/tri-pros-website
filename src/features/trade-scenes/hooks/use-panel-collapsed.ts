'use client'

import { useCallback, useSyncExternalStore } from 'react'

import { PANEL_COLLAPSED_KEY } from '@/features/trade-scenes/constants/panel-storage'

// Holds the choice for the life of the page when the store throws, and answers every read after the first write.
let inMemory: boolean | null = null
const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

function readCollapsed(): boolean {
  if (inMemory !== null) {
    return inMemory
  }
  try {
    return sessionStorage.getItem(PANEL_COLLAPSED_KEY) === '1'
  }
  catch {
    // storage unavailable: nothing was remembered, so the panel is open
    return false
  }
}

function writeCollapsed(next: boolean) {
  inMemory = next
  try {
    sessionStorage.setItem(PANEL_COLLAPSED_KEY, next ? '1' : '0')
  }
  catch {
    // storage unavailable: remembered in memory only
  }
  for (const listener of listeners) {
    listener()
  }
}

export function usePanelCollapsed(): [collapsed: boolean, setCollapsed: (next: boolean) => void] {
  const collapsed = useSyncExternalStore(subscribe, readCollapsed, () => false)
  const setCollapsed = useCallback((next: boolean) => writeCollapsed(next), [])
  return [collapsed, setCollapsed]
}
