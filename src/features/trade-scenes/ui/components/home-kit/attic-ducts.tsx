'use client'

import type { BoxSpec } from '@/features/trade-scenes/types'

import { useMemo } from 'react'
import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

import { EQUIPMENT, LOW_SLOPE, WALL_TOP_Y } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'

interface AtticDuctsProps {
  lowSlope: boolean
}

// Under a flat roof the runs squeeze into the joist space and the air handler sits in a closet below, out of sight.
const LOW_SLOPE_DROP = 0.24
const LOW_SLOPE_RADIUS = LOW_SLOPE.joistSpace * 0.25

function ductRuns(drop: number, radius: number): TubeGeometry[] {
  return EQUIPMENT.ductRuns.map((run) => {
    const curve = new CatmullRomCurve3(run.map(([x, y, z]) => new Vector3(x, y - drop, z)))
    return new TubeGeometry(curve, 24, radius, 10, false)
  })
}

export function AtticDucts({ lowSlope }: AtticDuctsProps) {
  const drop = lowSlope ? LOW_SLOPE_DROP : 0
  const radius = lowSlope ? LOW_SLOPE_RADIUS : EQUIPMENT.ductRadius
  const geometry = useOwnedGeometry(() => {
    const runs = ductRuns(drop, radius)
    const merged = mergeGeometries(runs)
    runs.forEach(run => run.dispose())
    return merged
  }, [drop, radius])

  // Each run ends at a register boot over its room.
  const boots = useMemo((): BoxSpec[] => EQUIPMENT.ductRuns.map((run) => {
    const [x, , z] = run[run.length - 1]
    return { size: [0.34, 0.12, 0.34], position: [x, WALL_TOP_Y + 0.06 + (lowSlope ? 0 : 0.2), z] }
  }), [lowSlope])
  const plenum = useMemo((): BoxSpec[] => (lowSlope ? [] : [{ size: EQUIPMENT.plenum.size, position: EQUIPMENT.plenum.position }]), [lowSlope])

  return (
    <group>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={HOME_PALETTE.duct} roughness={0.6} metalness={0.2} />
      </mesh>
      <MergedBoxes boxes={boots} color={HOME_PALETTE.ductBoot} radius={0.02} />
      {plenum.length > 0 && <MergedBoxes boxes={plenum} color={HOME_PALETTE.unit} radius={0.04} roughness={0.7} />}
    </group>
  )
}
