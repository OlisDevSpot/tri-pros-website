'use client'

import type { Group } from 'three'
import type { HomeAnchorId } from '@/features/trade-scenes/constants/home-anchors'
import type { HomeKitInputs, SceneTargets } from '@/features/trade-scenes/types'
import type { ResolvedPart } from '@/shared/modules/construction/core/types'

import { useEffect, useMemo, useRef } from 'react'

import { HEAT_ARROW_LOOK } from '@/features/trade-scenes/constants/heat-arrow-look'
import { HOME_GHOST_OPACITY, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { RAIN_PRESET_WEATHER } from '@/features/trade-scenes/constants/home-temperatures'
import { OWN_PAINT } from '@/features/trade-scenes/constants/home-thermal-zones'
import { HOME_PRIMARY_ASSEMBLY } from '@/features/trade-scenes/constants/scene-controls'
import { WEATHER_SKIES } from '@/features/trade-scenes/constants/weather-skies'
import { useSceneScan } from '@/features/trade-scenes/hooks/use-scene-scan'
import { homeHeatLanes } from '@/features/trade-scenes/lib/home-heat-lanes'
import { homePaintTemperatures } from '@/features/trade-scenes/lib/home-paint-temperatures'
import { homeRoofForm } from '@/features/trade-scenes/lib/home-roof-form'
import { laidInsulationDepth } from '@/features/trade-scenes/lib/laid-insulation-depth'
import { partState } from '@/features/trade-scenes/lib/part-state'
import { residentAct } from '@/features/trade-scenes/lib/resident-act'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { HeatArrows } from '@/features/trade-scenes/ui/components/heat-arrows'
import { CeilingLeak } from '@/features/trade-scenes/ui/components/home-kit/ceiling-leak'
import { ComfortProps } from '@/features/trade-scenes/ui/components/home-kit/comfort-props'
import { Foundation } from '@/features/trade-scenes/ui/components/home-kit/foundation'
import { HomeAnchorsLayer } from '@/features/trade-scenes/ui/components/home-kit/home-anchors-layer'
import { HomeEquipment } from '@/features/trade-scenes/ui/components/home-kit/home-equipment'
import { HomeRain } from '@/features/trade-scenes/ui/components/home-kit/home-rain'
import { HomeThermalPaint } from '@/features/trade-scenes/ui/components/home-kit/home-thermal-paint'
import { HouseRoof } from '@/features/trade-scenes/ui/components/home-kit/house-roof'
import { HouseShell } from '@/features/trade-scenes/ui/components/home-kit/house-shell'
import { ReadingLabels } from '@/features/trade-scenes/ui/components/home-kit/reading-labels'
import { Residents } from '@/features/trade-scenes/ui/components/home-kit/residents'
import { Rooms } from '@/features/trade-scenes/ui/components/home-kit/rooms'
import { WeatherSky } from '@/features/trade-scenes/ui/components/home-kit/weather-sky'
import { Yard } from '@/features/trade-scenes/ui/components/home-kit/yard'
import { applyGhost } from '@/features/trade-scenes/ui/lib/apply-ghost'
import { useEased } from '@/shared/components/scene/hooks/use-eased'
import { useSceneBurst } from '@/shared/components/scene/hooks/use-scene-burst'
import { CLIMATE_PRESETS } from '@/shared/modules/construction/core/constants/climate-presets'
import { seasonOf } from '@/shared/modules/construction/core/lib/season-of'

interface HomeKitProps {
  targets: SceneTargets
  inputs: HomeKitInputs
  // Changes whenever the home has something new to live through; each change wakes it for one burst.
  burstKey: string
  ghosted: boolean
  thermal: boolean
  onAnchorTap: (anchor: HomeAnchorId) => void
}

const NO_PARTS: readonly ResolvedPart[] = []

// The whole home, drawn once from the profile and the resolved roof: every trade's assembly kit sits at one of its anchors.
export function HomeKit({ targets, inputs, burstKey, ghosted, thermal, onAnchorTap }: HomeKitProps) {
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
  const wakeGhost = useSceneScan(house, (node) => {
    if (ghost.current < 1) {
      applyGhost(node, ghost.current)
    }
    return false
  })
  // The thermal camera swaps materials in and out under the ghost: whichever it hands the meshes takes the ghost's current
  // fade at once, including originals put back after the fade has moved on without them.
  useEffect(() => {
    if (house.current) {
      applyGhost(house.current, ghost.current)
    }
  }, [thermal])

  const roof = targets.assemblies[HOME_PRIMARY_ASSEMBLY]
  const parts = roof?.parts ?? NO_PARTS
  const form = roof?.form ?? null
  const lowSlope = form === 'low-slope'
  const { weather, climate, property } = inputs
  const sky = WEATHER_SKIES[weather]
  const setpoint = CLIMATE_PRESETS[climate][weather === 'rain' ? RAIN_PRESET_WEATHER : weather].setpoint
  const leaking = targets.leak.reachesInside > 0
  const act = residentAct(weather, targets.comfort, targets.leak.reachesInside)
  const roofForm = homeRoofForm(form)
  const season = seasonOf(weather)
  const heat = targets.heat
  const heatLanes = useMemo(() => heat !== null && season !== null ? homeHeatLanes(roofForm, heat, season) : [], [roofForm, heat, season])

  return (
    <>
      <WeatherSky weather={weather} />
      <group userData={thermalTag('exterior')}>
        <Yard ground={sky.ground} />
      </group>
      {/* Outside air is the thermal camera's reading for any part of the house no group below names otherwise. */}
      <group ref={house} userData={thermalTag('exterior')}>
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
        <Residents residents={targets.residents} act={act} burst={burst} thermal={thermal} />
        <group userData={thermalTag('interior')}>
          <ComfortProps fanning={season === 'summer' && targets.comfort === 'strained'} burst={burst} />
        </group>
        {leaking && (
          <group userData={thermalTag('interior')}>
            <CeilingLeak
              reachesInside={targets.leak.reachesInside}
              topY={WALL_TOP_Y + laidInsulationDepth(partState(parts, 'attic-insulation').material, lowSlope)}
              burst={burst}
            />
          </group>
        )}
      </group>
      {/* Rain around a zoomed assembly kit would fall through the kit's own sky. Under the thermal camera the streaks keep
          their own see-through look: painted, they would turn into solid sticks. */}
      {weather === 'rain' && !ghosted && (
        <group userData={thermalTag(OWN_PAINT)}>
          <HomeRain running={burst.running} gutters={partState(parts, 'gutter').material !== null} lowSlope={lowSlope} />
        </group>
      )}
      <HomeAnchorsLayer form={form} />
      {thermal && (
        <HomeThermalPaint
          temperatures={homePaintTemperatures({ readings: targets.heat?.readings ?? null, equipmentLoad: targets.equipmentLoad, weather, climate })}
          soakedPartIds={targets.leak.soakedPartIds}
          onRepaint={wakeGhost}
        />
      )}
      {/* While zoomed the assembly kit pins the readings in its section instead, under the same pin ids. */}
      {thermal && !ghosted && targets.heat !== null && <ReadingLabels form={form} />}
      {/* Unmounted rather than dimmed whenever they leave, so a hidden arrow never keeps the canvas drawing. Outside the
          house group, so neither the ghost nor the thermal paint touches them. */}
      {thermal && !ghosted && weather !== 'rain' && heat !== null && <HeatArrows lanes={heatLanes} size={HEAT_ARROW_LOOK.size.home} />}
    </>
  )
}
