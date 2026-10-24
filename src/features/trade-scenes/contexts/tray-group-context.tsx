'use client'

import { createContext, use } from 'react'

interface TrayGroupValue {
  closeTray: () => void
}

export const TrayGroupContext = createContext<TrayGroupValue | null>(null)

export function useTrayGroup(): TrayGroupValue {
  const group = use(TrayGroupContext)
  if (!group) {
    throw new Error('useTrayGroup must be used inside a TrayGroup')
  }
  return group
}
