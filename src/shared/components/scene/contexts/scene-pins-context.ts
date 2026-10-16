'use client'

import type { ScenePinRegistry } from '@/shared/components/scene/types'

import { createContext } from 'react'

// A React context does not cross the canvas boundary, so the same registry is provided on both sides of it.
export const ScenePinsContext = createContext<ScenePinRegistry | null>(null)
