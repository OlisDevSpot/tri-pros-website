import type { AssemblyKit } from '@/features/trade-scenes/constants/assembly-kits'
import type { AssemblyTargets, SceneResolveInputs, SceneTargets } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { TradeBillCuts } from '@/shared/modules/construction/core/schemas/bill-cuts'
import type { Assembly, FlowProfile, HeatWeather, ResolvedPart, ThermalWalk, WaterFlow } from '@/shared/modules/construction/core/types'

import { ASSEMBLY_KITS } from '@/features/trade-scenes/constants/assembly-kits'
import { INFER_EXISTING_CONDITIONS } from '@/features/trade-scenes/constants/existing-conditions'
import { ASSEMBLY_HEADINGS, ERA_PHRASE } from '@/features/trade-scenes/constants/home-scene-copy'
import { castResidents } from '@/features/trade-scenes/lib/cast-residents'
import { comfortFromReadings } from '@/features/trade-scenes/lib/comfort-from-readings'
import { sceneSavings } from '@/features/trade-scenes/lib/scene-savings'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { ASSEMBLY_IDS } from '@/shared/modules/construction/core/constants/assembly-ids'
import { CLIMATE_PRESETS } from '@/shared/modules/construction/core/constants/climate-presets'
import { ERA_FALLBACK } from '@/shared/modules/construction/core/constants/era-defaults'
import { relativeHeatFlow } from '@/shared/modules/construction/core/lib/relative-heat-flow'
import { relativeWaterFlow } from '@/shared/modules/construction/core/lib/relative-water-flow'
import { resolveAssembly } from '@/shared/modules/construction/core/lib/resolve-assembly'
import { thermalWalk } from '@/shared/modules/construction/core/lib/thermal-walk'

interface ResolvedAssembly {
  assembly: Assembly
  parts: ResolvedPart[]
  targets: AssemblyTargets
  // The model's flows, kept even when the kit cannot draw this weather: the home still shows the weather's effect on the house.
  walk: ThermalWalk | null
  heat: FlowProfile | null
  water: WaterFlow | null
}

function resolveKitAssembly(id: AssemblyId, kit: AssemblyKit, inputs: SceneResolveInputs): ResolvedAssembly {
  const infer = INFER_EXISTING_CONDITIONS[id]
  if (!infer) {
    throw new Error(`Assembly kit ${id} is registered, but nothing infers its existing conditions`)
  }
  const assembly = ASSEMBLIES[id]
  const { weather, climate } = inputs
  const existing = infer(inputs.property)
  const parts = resolveAssembly(assembly, { existing, proposedScopeIds: inputs.proposedScopeIds, view: inputs.view, addOns: inputs.addOns })

  const modelMode = assembly.modes[weather] ?? null
  const heatWeather: HeatWeather | null = weather === 'rain' ? null : weather
  const walk = modelMode === 'thermal' && heatWeather !== null ? thermalWalk(assembly, parts, heatWeather, climate) : null
  const heat = modelMode === 'thermal' && heatWeather !== null ? relativeHeatFlow(assembly, parts, heatWeather, climate) : null
  const water = modelMode === 'water' ? relativeWaterFlow(parts, weather === 'rain' ? 'rain' : 'irrigation') : null
  const drawn = kit.weathers.includes(weather)

  return {
    assembly,
    parts,
    walk,
    heat,
    water,
    targets: {
      assemblyId: id,
      form: existing.form,
      basis: existing.basis,
      parts,
      mode: drawn ? modelMode : null,
      heat: drawn ? heat : null,
      water: drawn ? water : null,
      walk: drawn ? walk : null,
    },
  }
}

function headingFor(inputs: SceneResolveInputs, resolved: readonly ResolvedAssembly[]): SceneTargets['heading'] {
  // The zoomed assembly speaks first; at home, the first kit with copy does.
  const candidates = [resolved.find(entry => entry.targets.assemblyId === inputs.zoom), ...resolved]
  const headed = candidates.find(entry => entry !== undefined && ASSEMBLY_HEADINGS[entry.targets.assemblyId] !== undefined)
  const copy = headed && ASSEMBLY_HEADINGS[headed.targets.assemblyId]
  if (!headed || !copy) {
    throw new Error('No registered assembly kit has heading copy')
  }
  return {
    eyebrow: copy.eyebrow,
    title: copy.title[headed.targets.basis](ERA_PHRASE[inputs.property.yearBuilt ?? ERA_FALLBACK]),
    lead: copy.lead[inputs.view][inputs.weather],
  }
}

// One call composes the construction model for every surface (home, assembly kit, panel), so a colour, a reading, a ribbon width and a
// dollar figure can never disagree.
export function resolveScene(inputs: SceneResolveInputs, cuts: TradeBillCuts, kits: Partial<Record<AssemblyId, AssemblyKit>> = ASSEMBLY_KITS): SceneTargets {
  const resolved = ASSEMBLY_IDS.flatMap((id) => {
    const kit = kits[id]
    return kit ? [resolveKitAssembly(id, kit, inputs)] : []
  })

  // The readings name a roof surface, an attic and a ceiling, so they come from the first thermal assembly in registry order.
  const thermal = resolved.find(entry => entry.walk !== null && entry.heat !== null)
  const readings = thermal?.walk?.readings ?? null
  const comfort = readings === null || inputs.weather === 'rain'
    ? null
    : comfortFromReadings(readings, CLIMATE_PRESETS[inputs.climate][inputs.weather].setpoint)
  const equipmentLoad = thermal?.heat?.boundaries.at(-1) ?? 0

  const rain = inputs.weather === 'rain' ? resolved.flatMap(entry => entry.water ? [entry.water] : []) : []
  const leak = {
    reachesInside: Math.max(0, ...rain.map(water => water.reachesInside)),
    // The rain walk also records worn parts it never reached, at zero.
    soakedPartIds: rain.flatMap(water => Object.keys(water.soaked).filter(id => water.soaked[id] > 0)),
  }

  const savings = sceneSavings({ ...inputs, resolved }, cuts)
  const { electric } = savings.cuts
  // The meter is electric: it shows the cost the panel shows once that bill is typed, and until then follows the heat the equipment fights.
  const meterSpeed = inputs.weather === 'rain' ? 0 : electric.bill > 0 ? electric.after / electric.bill : equipmentLoad

  return {
    assemblies: Object.fromEntries(resolved.map(entry => [entry.targets.assemblyId, entry.targets])),
    readings,
    comfort,
    equipmentLoad,
    meterSpeed,
    leak,
    residents: castResidents(inputs.household),
    savings,
    heading: headingFor(inputs, resolved),
  }
}
