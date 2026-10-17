'use client'

import type { Group } from 'three'
import type { HomeAnchorId } from '@/features/trade-scenes/constants/home-anchors'
import type { HomeKitInputs, SceneTargets } from '@/features/trade-scenes/types'
import type { ResolvedPart } from '@/shared/modules/construction/core/types'

import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'

import { HOME_GHOST_OPACITY, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PRIMARY_ASSEMBLY } from '@/features/trade-scenes/constants/scene-controls'
import { WEATHER_SKIES } from '@/features/trade-scenes/constants/weather-skies'
import { applyGhost } from '@/features/trade-scenes/lib/apply-ghost'
import { laidInsulationDepth } from '@/features/trade-scenes/lib/laid-insulation-depth'
import { partState } from '@/features/trade-scenes/lib/part-state'
import { residentAct } from '@/features/trade-scenes/lib/resident-act'
import { CeilingLeak } from '@/features/trade-scenes/ui/components/home-kit/ceiling-leak'
import { ComfortProps } from '@/features/trade-scenes/ui/components/home-kit/comfort-props'
import { Foundation } from '@/features/trade-scenes/ui/components/home-kit/foundation'
import { HomeAnchorsLayer } from '@/features/trade-scenes/ui/components/home-kit/home-anchors-layer'
import { HomeEquipment } from '@/features/trade-scenes/ui/components/home-kit/home-equipment'
import { HomeRain } from '@/features/trade-scenes/ui/components/home-kit/home-rain'
import { HouseRoof } from '@/features/trade-scenes/ui/components/home-kit/house-roof'
import { HouseShell } from '@/features/trade-scenes/ui/components/home-kit/house-shell'
import { Residents } from '@/features/trade-scenes/ui/components/home-kit/residents'
import { Rooms } from '@/features/trade-scenes/ui/components/home-kit/rooms'
import { WeatherSky } from '@/features/trade-scenes/ui/components/home-kit/weather-sky'
import { Yard } from '@/features/trade-scenes/ui/components/home-kit/yard'
import { useEased } from '@/shared/components/scene/hooks/use-eased'
import { useSceneBurst } from '@/shared/components/scene/hooks/use-scene-burst'
import { CLIMATE_PRESETS } from '@/shared/modules/construction/core/constants/climate-presets'

interface HomeKitProps {
  targets: SceneTargets
  inputs: HomeKitInputs
  // Changes whenever the home has something new to live through; each change wakes it for one burst.
  burstKey: string
  ghosted: boolean
  onAnchorTap: (anchor: HomeAnchorId) => void
}

const NO_PARTS: readonly ResolvedPart[] = []

// The whole home, drawn once from the profile and the resolved roof: every trade's assembly kit sits at one of its anchors.
export function HomeKit({ targets, inputs, burstKey, ghosted, onAnchorTap }: HomeKitProps) {
  const house = useRef<Group>(null)
  const ghost = useRef(1)
  const burst = useSceneBurst(burstKey)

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
  const parts = roof?.parts ?? NO_PARTS
  const form = roof?.form ?? null
  const lowSlope = form === 'low-slope'
  const { weather, climate, property } = inputs
  const sky = WEATHER_SKIES[weather]
  // Southern California rain falls in the heating season, so the thermostat holds its winter setting through a storm.
  const setpoint = CLIMATE_PRESETS[climate][weather === 'rain' ? 'winter' : weather].setpoint
  const leaking = targets.leak.reachesInside > 0
  const act = residentAct(weather, targets.comfort, targets.leak.reachesInside)

  return (
    <>
      <WeatherSky weather={weather} />
      <Yard ground={sky.ground} />
      <group ref={house}>
        <Foundation foundationType={property.foundationType} />
        <HouseShell foundationType={property.foundationType} windowsType={property.windowsType} windowGlow={sky.windowGlow} />
        <Rooms roomLight={sky.roomLight} />
        <HouseRoof form={form} parts={parts} tappable={!ghosted} onTap={() => onAnchorTap('roof')} />
        <HomeEquipment
          hvacType={property.hvacType}
          hvacComponents={property.hvacComponents}
          lowSlope={lowSlope}
          weather={weather}
          load={targets.equipmentLoad}
          meterSpeed={targets.meterSpeed}
          setpoint={setpoint}
          burst={burst}
        />
        <Residents residents={targets.residents} act={act} burst={burst} />
        <ComfortProps fanning={weather === 'summer' && targets.comfort === 'strained'} burst={burst} />
        {leaking && (
          <CeilingLeak
            reachesInside={targets.leak.reachesInside}
            topY={WALL_TOP_Y + laidInsulationDepth(partState(parts, 'attic-insulation').material, lowSlope)}
            burst={burst}
          />
        )}
      </group>
      {/* Rain around a zoomed assembly kit would fall through the kit's own sky. */}
      {weather === 'rain' && !ghosted && <HomeRain running={burst.running} gutters={partState(parts, 'gutter').material !== null} lowSlope={lowSlope} />}
      <HomeAnchorsLayer form={form} />
    </>
  )
}
