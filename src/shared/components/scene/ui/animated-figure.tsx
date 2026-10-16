'use client'

import type { ReactNode } from 'react'

import { useGltfAsset } from '@/shared/components/scene/hooks/use-gltf-asset'
import { LoadedFigure } from '@/shared/components/scene/ui/loaded-figure'

interface AnimatedFigureProps {
  url: string
  clip: string
  palette: Record<string, string>
  running: boolean
  thermal?: { color: string }
  fallback: ReactNode
}

export function AnimatedFigure({ url, fallback, ...rest }: AnimatedFigureProps) {
  const asset = useGltfAsset(url)
  return asset ? <LoadedFigure asset={asset} {...rest} /> : fallback
}
