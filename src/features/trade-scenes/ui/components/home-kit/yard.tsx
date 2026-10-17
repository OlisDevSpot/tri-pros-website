'use client'

import type { WeatherSky } from '@/features/trade-scenes/types'

import { YARD } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { YardBlobs } from '@/features/trade-scenes/ui/components/home-kit/yard-blobs'

interface YardProps {
  ground: WeatherSky['ground']
}

const PAVING = [YARD.walk, YARD.driveway]
const BACK_WALL = [YARD.backWall]

// Each crown is three overlapping masses, lower and wider at the sides, the way a pepper or oak tree reads from the street.
const CROWNS = YARD.trees.flatMap(({ position: [x, , z], height, crown }) => [
  [x, height, z, crown] as const,
  [x - crown * 0.7, height - crown * 0.45, z + 0.3, crown * 0.72] as const,
  [x + crown * 0.65, height - crown * 0.35, z - 0.25, crown * 0.78] as const,
])

const TRUNK_RADIUS = 0.16

export function Yard({ ground }: YardProps) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[YARD.radius, 64]} />
        <meshStandardMaterial color={ground.color} roughness={ground.roughness} />
      </mesh>
      <MergedBoxes boxes={PAVING} color={HOME_PALETTE.path} radius={0.008} roughness={0.85} receiveShadow />
      <MergedBoxes boxes={BACK_WALL} color={HOME_PALETTE.blockWall} radius={0.04} castShadow receiveShadow />
      {YARD.trees.map(({ position, height }) => (
        <mesh key={position.join(',')} position={[position[0], height / 2, position[2]]} castShadow>
          <cylinderGeometry args={[TRUNK_RADIUS * 0.7, TRUNK_RADIUS, height, 10]} />
          <meshStandardMaterial color={HOME_PALETTE.trunk} roughness={0.95} />
        </mesh>
      ))}
      <YardBlobs blobs={CROWNS} color={HOME_PALETTE.crown} />
      <YardBlobs blobs={YARD.shrubs} color={HOME_PALETTE.shrub} />
    </group>
  )
}
