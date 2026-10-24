'use client'

import { createContext, use } from 'react'

interface TrayGroup {
  closeTray: () => void
}

export const TrayGroupContext = createContext<TrayGroup | null>(null)

export function useTrayGroup(): TrayGroup {
  const group = use(TrayGroupContext)
  if (!group) {
    throw new Error('useTrayGroup must be used inside a TrayGroup')
  }
  return group
}
