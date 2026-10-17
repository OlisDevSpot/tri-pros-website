import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { FlowProfile, ResolvedPart, ThermalReadings, WaterFlow, Weather } from '@/shared/modules/construction/core/types'

import { KIT_FRAME_PAINT_ZONE, KIT_PART_PAINT_ZONES } from '@/features/trade-scenes/constants/roof-attic-flows'
import { homePaintTemperatures } from '@/features/trade-scenes/lib/home-paint-temperatures'
import { normalizeOnScale } from '@/shared/components/scene/lib/normalize-on-scale'
import { THERMAL_SCALE_F } from '@/shared/modules/construction/core/constants/climate-presets'

/** A part's temperatures on the fixed thermal scale, 0..1: its face toward the rooms and its face toward the sky. */
export interface PartPaint {
  inner: number
  outer: number
}

interface KitPaintSources {
  parts: readonly ResolvedPart[]
  heat: FlowProfile | null
  water: WaterFlow | null
  weather: Weather
  climate: Climate
  readings: ThermalReadings | null
}

// What the thermal camera paints each kit part: the heat walk's own face temperatures through the part when there is one, so the
// section shows where the heat stops. With no walk (a storm) every part reads as the home's zone around it, and a part the rain
// soaked reads as the home's soaked parts do, so the zoomed kit and the house never disagree.
export function kitPaintTemperatures({ parts, heat, water, weather, climate, readings }: KitPaintSources): { parts: Record<string, PartPaint>, frame: PartPaint } {
  const home = homePaintTemperatures({ readings, equipmentLoad: 0, weather, climate })
  const flat = (fahrenheit: number): PartPaint => {
    const t = normalizeOnScale(fahrenheit, THERMAL_SCALE_F)
    return { inner: t, outer: t }
  }
  const soaked = new Set(water ? Object.keys(water.soaked).filter(id => water.soaked[id] > 0) : [])

  const painted: Record<string, PartPaint> = {}
  for (const part of parts) {
    if (part.material === null) {
      continue
    }
    const walked = heat?.parts[part.id]
    painted[part.id] = soaked.has(part.id)
      ? flat(home.soaked)
      : walked ?? flat(home[KIT_PART_PAINT_ZONES[part.id] ?? 'roof'])
  }
  return { parts: painted, frame: flat(home[KIT_FRAME_PAINT_ZONE]) }
}
