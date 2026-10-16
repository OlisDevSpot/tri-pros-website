'use client'

import type { ThreeEvent } from '@react-three/fiber'
import type { LookDevOptions, SectionLayer as SectionLayerData } from '@/features/trade-scenes/types'

import { useEffect, useMemo } from 'react'

import { SECTION_DEPTH, SECTION_WIDTH } from '@/features/trade-scenes/constants/look-dev-section'
import { createNoiseTexture } from '@/shared/components/scene/lib/create-noise-texture'
import { Slab } from '@/shared/components/scene/ui/slab'
import { ThermalMaterial } from '@/shared/components/scene/ui/thermal-material'

interface SectionLayerProps {
  layer: SectionLayerData
  thickness: number
  y: number
  options: LookDevOptions
  onEmphasize: (id: string) => void
}

export function SectionLayer({ layer, thickness, y, options, onEmphasize }: SectionLayerProps) {
  const ghosted = options.emphasized !== null && options.emphasized !== layer.id
  const opacity = ghosted ? 0.18 : 1
  const texture = useMemo(
    () => (options.treatment === 'clay' || layer.texture === 'smooth' ? null : createNoiseTexture(layer.texture, layer.color)),
    [options.treatment, layer.texture, layer.color],
  )
  useEffect(() => () => texture?.dispose(), [texture])

  const handleClick = (event: ThreeEvent<MouseEvent>) => {
    if (ghosted || event.delta > 6) {
      return
    }
    event.stopPropagation()
    onEmphasize(layer.id)
  }

  const [inner, outer] = layer.temperature[options.season][options.view]
  return (
    <Slab size={[SECTION_WIDTH, thickness, SECTION_DEPTH]} position={[0, y + thickness / 2, 0]} onClick={handleClick}>
      {options.heat && options.renderer === 'webgl'
        ? <ThermalMaterial inner={inner} outer={outer} halfThickness={thickness / 2} season={options.season} style={options.thermalStyle} opacity={opacity} />
        : (
            // three compiles opacity into the program, so a solid material cannot turn see-through in place.
            <meshStandardMaterial
              key={ghosted ? 'ghosted' : 'solid'}
              color={texture ? '#ffffff' : layer.color}
              map={texture}
              roughness={options.treatment === 'studio' ? 0.7 : 0.9}
              transparent={opacity < 1}
              opacity={opacity}
              depthWrite={opacity > 0.5}
            />
          )}
    </Slab>
  )
}
