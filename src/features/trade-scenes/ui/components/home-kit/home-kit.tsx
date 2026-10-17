'use client'

import type { Group } from 'three'
import type { HomeAnchorId } from '@/features/trade-scenes/constants/home-anchors'
import type { HomeKitInputs, SceneTargets } from '@/features/trade-scenes/types'
import type { ResolvedPart } from '@/shared/modules/construction/core/types'

import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'

import { HOME_GHOST_OPACITY } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PRIMARY_ASSEMBLY } from '@/features/trade-scenes/constants/scene-controls'
import { WEATHER_SKIES } from '@/features/trade-scenes/constants/weather-skies'
import { applyGhost } from '@/features/trade-scenes/lib/apply-ghost'
import { Foundation } from '@/features/trade-scenes/ui/components/home-kit/foundation'
import { HomeAnchorsLayer } from '@/features/trade-scenes/ui/components/home-kit/home-anchors-layer'
import { HomeEquipment } from '@/features/trade-scenes/ui/components/home-kit/home-equipment'
import { HouseRoof } from '@/features/trade-scenes/ui/components/home-kit/house-roof'
import { HouseShell } from '@/features/trade-scenes/ui/components/home-kit/house-shell'
import { Rooms } from '@/features/trade-scenes/ui/components/home-kit/rooms'
import { WeatherSky } from '@/features/trade-scenes/ui/components/home-kit/weather-sky'
import { Yard } from '@/features/trade-scenes/ui/components/home-kit/yard'
import { useEased } from '@/shared/components/scene/hooks/use-eased'

interface HomeKitProps {
  targets: SceneTargets
  inputs: HomeKitInputs
  ghosted: boolean
  onAnchorTap: (anchor: HomeAnchorId) => void
}

const NO_PARTS: readonly ResolvedPart[] = []

// The whole home, drawn once from the profile and the resolved roof: every trade's assembly kit sits at one of its anchors.
export function HomeKit({ targets, inputs, ghosted, onAnchorTap }: HomeKitProps) {
  const house = useRef<Group>(null)
  const ghost = useRef(1)

  useEased(ghosted ? HOME_GHOST_OPACITY : 1, (value) => {
    ghost.current = value
    if (house.current) {
      applyGhost(house.current, value)
    }
  })
  // A part that mounts while the home is a ghost (a model finishing its load, a new covering) joins the ghost on its first frame.
  useFrame(() => {
    if (ghost.current < 1 && house.current) {
      applyGhost(house.current, ghost.current)
    }
  })

  const roof = targets.assemblies[HOME_PRIMARY_ASSEMBLY]
  const form = roof?.form ?? null
  const sky = WEATHER_SKIES[inputs.weather]
  const { property } = inputs

  return (
    <>
      <WeatherSky weather={inputs.weather} />
      <Yard ground={sky.ground} />
      <group ref={house}>
        <Foundation foundationType={property.foundationType} />
        <HouseShell foundationType={property.foundationType} windowsType={property.windowsType} windowGlow={sky.windowGlow} />
        <Rooms roomLight={sky.roomLight} />
        <HouseRoof form={form} parts={roof?.parts ?? NO_PARTS} tappable={!ghosted} onTap={() => onAnchorTap('roof')} />
        <HomeEquipment hvacType={property.hvacType} hvacComponents={property.hvacComponents} lowSlope={form === 'low-slope'} />
      </group>
      <HomeAnchorsLayer form={form} />
    </>
  )
}
