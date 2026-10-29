'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'

import { useMemo } from 'react'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import { LOW_SLOPE_DUCTS } from '@/features/trade-scenes/constants/home-details'
import { EQUIPMENT, LOW_SLOPE, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { EQUIPMENT_STRAIN } from '@/features/trade-scenes/constants/home-life'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { useHeatGlow } from '@/features/trade-scenes/hooks/use-heat-glow'
import { wornShare, wornValue } from '@/features/trade-scenes/lib/part-state'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'

interface AtticDuctsProps {
  lowSlope: boolean
  heatLoad: number
  material: string | null
  wear: number
  /** Whether a furnace-and-coil sits in the attic; a package unit has none, its air comes down from the roof. */
  airHandler: boolean
}

// A package unit's air comes down a chase from the roof into a bare trunk the runs leave from.
const TRUNK = { size: [0.4, 0.22, 0.4], position: [EQUIPMENT.plenum.position[0], EQUIPMENT.plenum.position[1] - 0.12, EQUIPMENT.plenum.position[2]] } as const

// Under a flat roof the air handler sits in a closet below, out of sight.
const LOW_SLOPE_RADIUS = LOW_SLOPE.joistSpace * LOW_SLOPE_DUCTS.radiusShare

// The runs sag between their ends by `sag`, deepest midway.
function ductRuns(drop: number, radius: number, sag: number): TubeGeometry[] {
  return EQUIPMENT.ductRuns.map((run) => {
    const curve = new CatmullRomCurve3(run.map(([x, y, z], index) => new Vector3(x, y - drop - sag * Math.sin(Math.PI * index / (run.length - 1)), z)))
    return new TubeGeometry(curve, 24, radius, 10, false)
  })
}

// On a winter night the furnace's warm air shows as a glow at the plenum and at each register, as strong as the load.
export function AtticDucts({ lowSlope, heatLoad, material, wear, airHandler }: AtticDuctsProps) {
  const bootGlow = useHeatGlow(heatLoad)
  const plenumGlow = useHeatGlow(heatLoad)
  const drop = lowSlope ? LOW_SLOPE_DUCTS.drop : 0
  const renewed = material === 'r6-silver-flex' || material === 'r8-flex'
  const girth = material === 'r8-flex' ? WEAR_LOOKS.newDucts.r8Girth : 1
  const radius = (lowSlope ? LOW_SLOPE_RADIUS : EQUIPMENT.ductRadius) * girth
  const sag = renewed ? 0 : WEAR_LOOKS.ducts.sag * wornShare(wear)
  const geometry = useOwnedGeometry(() => {
    const runs = ductRuns(drop, radius, sag)
    const merged = mergeGeometries(runs)
    runs.forEach(run => run.dispose())
    return merged
  }, [drop, radius, sag])

  // Each run ends at a register boot over its room.
  const boots = useMemo((): BoxSpec[] => EQUIPMENT.ductRuns.map((run) => {
    const [x, , z] = run[run.length - 1]
    return { size: [0.34, 0.12, 0.34], position: [x, WALL_TOP_Y + 0.06 + (lowSlope ? 0 : 0.2), z] }
  }), [lowSlope])
  const plenum = useMemo((): BoxSpec[] => (lowSlope ? [] : [airHandler ? { size: EQUIPMENT.plenum.size, position: EQUIPMENT.plenum.position } : { size: TRUNK.size, position: TRUNK.position }]), [lowSlope, airHandler])

  return (
    <group>
      <mesh geometry={geometry}>
        {renewed
          ? <meshStandardMaterial color={HOME_PALETTE.ductSilver} roughness={WEAR_LOOKS.newDucts.roughness} metalness={WEAR_LOOKS.newDucts.metalness} />
          : <meshStandardMaterial color={wornColor(HOME_PALETTE.duct, WEAR_LOOKS.ducts.dull, wear)} roughness={wornValue(0.6, WEAR_LOOKS.ducts.roughness, wear)} metalness={0.2} />}
      </mesh>
      <MergedBoxes boxes={boots} color={HOME_PALETTE.ductBoot} radius={0.02} emissive={EQUIPMENT_STRAIN.heat.color} materialRef={bootGlow} />
      {plenum.length > 0 && <MergedBoxes boxes={plenum} color={airHandler ? HOME_PALETTE.unit : HOME_PALETTE.ductBoot} radius={0.04} roughness={0.7} emissive={EQUIPMENT_STRAIN.heat.color} materialRef={plenumGlow} />}
    </group>
  )
}
