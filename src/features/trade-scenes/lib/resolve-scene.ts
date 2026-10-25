import type { AssemblyKit } from '@/features/trade-scenes/constants/assembly-kits'
import type { AssemblyTargets, HomeShell, SceneResolveInputs, SceneTargets } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { TradeBillCuts } from '@/shared/modules/construction/core/schemas/bill-cuts'
import type { Assembly, ResolvedPart, WaterFlow } from '@/shared/modules/construction/core/types'

import { ASSEMBLY_KITS } from '@/features/trade-scenes/constants/assembly-kits'
import { INFER_EXISTING_CONDITIONS } from '@/features/trade-scenes/constants/existing-conditions'
import { METER_LEVEL } from '@/features/trade-scenes/constants/home-heat-figures'
import { ASSEMBLY_HEADINGS, ERA_PHRASE } from '@/features/trade-scenes/constants/home-scene-copy'
import { castResidents } from '@/features/trade-scenes/lib/cast-residents'
import { comfortFromReadings } from '@/features/trade-scenes/lib/comfort-from-readings'
import { homeHeat } from '@/features/trade-scenes/lib/home-heat'
import { homeRoofForm } from '@/features/trade-scenes/lib/home-roof-form'
import { sceneSavings } from '@/features/trade-scenes/lib/scene-savings'
import { ASSEMBLIES } from '@/shared/modules/construction/core/constants/assemblies'
import { ASSEMBLY_IDS } from '@/shared/modules/construction/core/constants/assembly-ids'
import { CLIMATE_PRESETS } from '@/shared/modules/construction/core/constants/climate-presets'
import { ERA_FALLBACK } from '@/shared/modules/construction/core/constants/era-defaults'
import { relativeWaterFlow } from '@/shared/modules/construction/core/lib/relative-water-flow'
import { resolveAssembly } from '@/shared/modules/construction/core/lib/resolve-assembly'

interface ResolvedAssembly {
  assembly: Assembly
  parts: ResolvedPart[]
  targets: AssemblyTargets
  water: WaterFlow | null
}

function resolveKitAssembly(id: AssemblyId, kit: AssemblyKit, inputs: SceneResolveInputs): ResolvedAssembly {
  const infer = INFER_EXISTING_CONDITIONS[id]
  if (!infer) {
    throw new Error(`Assembly kit ${id} is registered, but nothing infers its existing conditions`)
  }
  const assembly = ASSEMBLIES[id]
  const { weather } = inputs
  const existing = infer(inputs.property)
  const parts = resolveAssembly(assembly, { existing, proposedScopeIds: inputs.proposedScopeIds, view: inputs.view, efficiencyUpgrades: inputs.efficiencyUpgrades })

  const modelMode = assembly.modes[weather] ?? null
  const water = modelMode === 'water' ? relativeWaterFlow(parts, weather === 'rain' ? 'rain' : 'irrigation') : null
  const drawn = kit.weathers.includes(weather)

  return {
    assembly,
    parts,
    water,
    targets: {
      assemblyId: id,
      form: existing.form,
      basis: existing.basis,
      parts,
      mode: drawn ? modelMode : null,
      water: drawn ? water : null,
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

  // The shell is the roof and attic's parts for now; no kit resolving it leaves the home as it starts.
  const roofAttic = resolved.find(entry => entry.targets.assemblyId === 'roof-attic')
  const shell: HomeShell = {
    parts: roofAttic?.parts ?? [],
    form: homeRoofForm(roofAttic?.targets.form),
    windows: inputs.property.windowsType,
    paint: 'regular',
  }
  const heat = inputs.weather === 'rain' ? null : homeHeat(inputs.climate, inputs.weather, shell)
  const comfort = inputs.weather === 'rain' || heat === null
    ? null
    : comfortFromReadings(heat.readings, CLIMATE_PRESETS[inputs.climate][inputs.weather].setpoint)
  const equipmentLoad = heat?.load ?? 0

  const rain = inputs.weather === 'rain' ? resolved.flatMap(entry => entry.water ? [entry.water] : []) : []
  const leak = {
    reachesInside: Math.max(0, ...rain.map(water => water.reachesInside)),
    // The rain walk also records worn parts it never reached, at zero.
    soakedPartIds: rain.flatMap(water => Object.keys(water.soaked).filter(id => water.soaked[id] > 0)),
  }

  const savings = sceneSavings({ ...inputs, resolved }, cuts)
  const { electric } = savings.cuts
  // The meter is electric: a month's draw in this weather, less the share the bill's cut takes off.
  const meterSpeed = inputs.weather === 'rain' ? 0 : METER_LEVEL[inputs.weather] * (1 - electric.combined)

  return {
    assemblies: Object.fromEntries(resolved.map(entry => [entry.targets.assemblyId, entry.targets])),
    heat,
    comfort,
    equipmentLoad,
    meterSpeed,
    leak,
    residents: castResidents(inputs.household),
    savings,
    heading: headingFor(inputs, resolved),
  }
}
