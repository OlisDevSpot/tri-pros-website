'use client'

import type { HouseWall } from '@/features/trade-scenes/types'
import type { WindowsType } from '@/shared/modules/construction/core/constants/enums'

import { useMemo } from 'react'

import { HOUSE, HOUSE_WALLS, WALL_TOP_Y, WINDOW_FRAMES } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { facesSummerSun } from '@/features/trade-scenes/lib/faces-summer-sun'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { wallBoxes } from '@/features/trade-scenes/lib/wall-boxes'
import { windowBoxes } from '@/features/trade-scenes/lib/window-boxes'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface HouseShellProps {
  windowsType: WindowsType | null
  windowGlow: number
}

const WALLS = Object.values(HOUSE_WALLS)
const SUNLIT_WALLS = WALLS.filter(wall => facesSummerSun(wall.run === 'z' ? wall.outward : 0, wall.run === 'x' ? wall.outward : 0))
const SHADED_WALLS = WALLS.filter(wall => !SUNLIT_WALLS.includes(wall))
const STUCCO_THICKNESS = HOUSE.wallThickness - HOUSE.paintThickness

// The stucco skin of the back and side walls; the front wall is left off so the rooms open toward the camera like a dollhouse.
// It stops at the floor's underside on either foundation, and the slab edge or the vented skirt shows below it.
function stuccoBoxes(walls: readonly HouseWall[]) {
  return walls.flatMap(wall => wallBoxes(wall, {
    from: wall.from,
    to: wall.to,
    offset: HOUSE.paintThickness / 2,
    thickness: STUCCO_THICKNESS,
    bottom: HOUSE.floorY - HOUSE.floorThickness,
    top: WALL_TOP_Y,
    floorY: HOUSE.floorY,
  }))
}

// Split by the summer sun, so the thermal camera can warm the walls the afternoon light falls on.
const SUNLIT_STUCCO = stuccoBoxes(SUNLIT_WALLS)
const SHADED_STUCCO = stuccoBoxes(SHADED_WALLS)

export function HouseShell({ windowsType, windowGlow }: HouseShellProps) {
  // Unknown glazing draws as single: the common case in the homes we visit, and the one the work changes.
  const frame = WINDOW_FRAMES[windowsType ?? 'single']
  const { frames, glass } = useMemo(() => {
    const parts = WALLS.flatMap(wall => wall.openings.map(opening => windowBoxes(wall, opening, frame, HOUSE.floorY, HOUSE.wallThickness)))
    return { frames: parts.flatMap(part => part.frames), glass: parts.flatMap(part => part.glass) }
  }, [frame])

  return (
    <group>
      <group userData={thermalTag('sunlit')}>
        <MergedBoxes boxes={SUNLIT_STUCCO} color={HOME_PALETTE.stucco} castShadow receiveShadow />
      </group>
      <MergedBoxes boxes={SHADED_STUCCO} color={HOME_PALETTE.stucco} castShadow receiveShadow />
      <MergedBoxes boxes={frames} color={HOME_PALETTE.trim} radius={0.01} roughness={0.7} />
      <group userData={thermalTag('window')}>
        <MergedBoxes boxes={glass} color={HOME_PALETTE.glass} roughness={0.08} opacity={0.4} emissive={HOME_PALETTE.glassGlow} emissiveIntensity={windowGlow} />
      </group>
    </group>
  )
}
