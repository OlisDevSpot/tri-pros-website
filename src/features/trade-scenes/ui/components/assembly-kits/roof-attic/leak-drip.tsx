'use client'

import type { Mesh } from 'three'
import type { RibbonPoint } from '@/features/trade-scenes/lib/ribbon-paths'
import type { SceneBurst } from '@/shared/components/scene/types'

import { useRef } from 'react'

import { LEAK } from '@/features/trade-scenes/constants/home-life'
import { KIT_DRIP } from '@/features/trade-scenes/constants/roof-attic-flows'
import { useBurstMotion } from '@/shared/components/scene/hooks/use-burst-motion'

interface LeakDripProps {
  /** Under the ceiling, where the rain that got past it gathers. */
  at: RibbonPoint
  burst: SceneBurst
}

const { drip } = LEAK
const RADIUS = drip.radius * KIT_DRIP.scale
// The drop gathers under the ceiling for the first part of each period, then falls under gravity.
const GATHER = 0.45

// The home's drip, at section scale: drops fall during a burst, and at rest the next one hangs on the ceiling.
export function LeakDrip({ at, burst }: LeakDripProps) {
  const drop = useRef<Mesh>(null)
  const phase = useRef(0)
  const [x, y, z] = at
  const top = y - RADIUS

  useBurstMotion(burst, (life, seconds) => {
    const next = phase.current + seconds / drip.periodSeconds
    // A wound-down burst lets the drop in flight land, then holds the next one on the ceiling.
    phase.current = next >= 1 && life < 0.5 ? 0 : next % 1
    const resting = life === 0 && seconds === 0
    const falling = resting ? 0 : Math.max(0, (phase.current - GATHER) / (1 - GATHER))
    const growing = resting ? 1 : Math.min(1, phase.current / GATHER)
    if (drop.current) {
      drop.current.position.y = top - KIT_DRIP.fall * falling * falling
      drop.current.scale.setScalar(0.4 + 0.6 * growing)
    }
  })

  return (
    <mesh ref={drop} position={[x, top, z]}>
      <sphereGeometry args={[RADIUS, 12, 8]} />
      <meshStandardMaterial color={drip.color} roughness={0.1} />
    </mesh>
  )
}
