import type { HeatEffect, HomeHeat, HomeShell } from '@/features/trade-scenes/types'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { HeatWeather } from '@/shared/modules/construction/core/types'

import { READING_IDS } from '@/features/trade-scenes/constants/home-anchors'
import { BOUNCE_MAX, PAINT_HEAT_EFFECTS, PART_HEAT_EFFECTS, ROOF_FORM_HEAT_EFFECTS, STARTING_HOME_HEAT, WINDOW_HEAT_EFFECTS } from '@/features/trade-scenes/constants/home-heat-figures'

const clamp = (value: number, max: number) => Math.min(max, Math.max(0, value))

function applied(heat: HomeHeat, effect: HeatEffect | undefined): HomeHeat {
  if (!effect) {
    return heat
  }
  const readings = { ...heat.readings }
  for (const id of READING_IDS) {
    readings[id] += effect.readings?.[id] ?? 0
  }
  const { flows, bounce } = heat
  const passes = effect.flows?.roofPasses ?? [1, 1]
  return {
    readings,
    flows: {
      roofSource: clamp(flows.roofSource * (effect.flows?.roofSource ?? 1), 1),
      roofPasses: [clamp(flows.roofPasses[0] * passes[0], 1), clamp(flows.roofPasses[1] * passes[1], 1)],
      wall: clamp(flows.wall * (effect.flows?.wall ?? 1), 1),
      window: clamp(flows.window * (effect.flows?.window ?? 1), 1),
    },
    bounce: {
      covering: clamp(bounce.covering + (effect.bounce?.covering ?? 0), BOUNCE_MAX),
      barrier: clamp(bounce.barrier + (effect.bounce?.barrier ?? 0), BOUNCE_MAX),
      wall: clamp(bounce.wall + (effect.bounce?.wall ?? 0), BOUNCE_MAX),
    },
    load: clamp(heat.load * (effect.load ?? 1), 1),
  }
}

// A part's condition never matters: an effect applies once, however the home came to have it.
export function homeHeat(climate: Climate, weather: HeatWeather, shell: HomeShell): HomeHeat {
  let heat: HomeHeat = applied({ ...STARTING_HOME_HEAT[climate][weather], bounce: { covering: 0, barrier: 0, wall: 0 } }, ROOF_FORM_HEAT_EFFECTS[shell.form]?.[weather])
  for (const [partId, byMaterial] of Object.entries(PART_HEAT_EFFECTS)) {
    const part = shell.parts.find(candidate => candidate.id === partId)
    if (part) {
      heat = applied(heat, byMaterial[part.material ?? 'absent']?.[weather])
    }
  }
  heat = applied(heat, WINDOW_HEAT_EFFECTS[shell.windows ?? 'single']?.[weather])
  return applied(heat, PAINT_HEAT_EFFECTS[shell.paint]?.[weather])
}
