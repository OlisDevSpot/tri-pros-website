'use client'

import type { HouseWall } from '@/features/trade-scenes/types'
import type { WindowsType } from '@/shared/modules/construction/core/constants/enums'

import { useMemo } from 'react'

import { HOME_FADE_TAGS } from '@/features/trade-scenes/constants/home-fades'
import { FRONT_DOOR, FRONT_DOOR_FRAME, FRONT_WALL, HOUSE, HOUSE_WALLS, WALL_TOP_Y, WINDOW_FRAMES } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { facesSummerSun } from '@/features/trade-scenes/lib/faces-summer-sun'
import { wornValue } from '@/features/trade-scenes/lib/part-state'
import { stuccoCracks } from '@/features/trade-scenes/lib/stucco-cracks'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { wallBox, wallBoxes } from '@/features/trade-scenes/lib/wall-boxes'
import { windowBoxes } from '@/features/trade-scenes/lib/window-boxes'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

interface HouseShellProps {
  windowsType: WindowsType | null
  frameWear: number
  glassWear: number
  paintWear: number
  coolPaint: boolean
  windowGlow: number
}

const WALLS = Object.values(HOUSE_WALLS)
const SUNLIT_WALLS = WALLS.filter(wall => facesSummerSun(wall.run === 'z' ? wall.outward : 0, wall.run === 'x' ? wall.outward : 0))
const SHADED_WALLS = WALLS.filter(wall => !SUNLIT_WALLS.includes(wall))
const STUCCO_THICKNESS = HOUSE.wallThickness - HOUSE.paintThickness

const STUCCO_BOTTOM = HOUSE.floorY - HOUSE.floorThickness

// The stucco skin of the back and side walls; Partly open leaves the front wall off so the rooms open toward the camera like
// a dollhouse. It stops at the floor's underside on either foundation, and the slab edge or the vented skirt shows below it.
function stuccoBoxes(walls: readonly HouseWall[]) {
  return walls.flatMap(wall => wallBoxes(wall, {
    from: wall.from,
    to: wall.to,
    offset: HOUSE.paintThickness / 2,
    thickness: STUCCO_THICKNESS,
    bottom: STUCCO_BOTTOM,
    top: WALL_TOP_Y,
    floorY: HOUSE.floorY,
  }))
}

// Split by the summer sun, so the thermal camera can warm the walls the afternoon light falls on.
const SUNLIT_STUCCO = stuccoBoxes(SUNLIT_WALLS)
const SHADED_STUCCO = stuccoBoxes(SHADED_WALLS)

// Drawn full thickness in stucco with no room paint on its inside face: the inside only shows through the glass.
const FRONT_OPENINGS = [...FRONT_WALL.openings, FRONT_DOOR]
const FRONT_STUCCO = wallBoxes(FRONT_WALL, {
  from: FRONT_WALL.from,
  to: FRONT_WALL.to,
  offset: 0,
  thickness: HOUSE.wallThickness,
  bottom: STUCCO_BOTTOM,
  top: WALL_TOP_Y,
  floorY: HOUSE.floorY,
}, FRONT_OPENINGS)
const FRONT_ZONE = facesSummerSun(0, FRONT_WALL.outward) ? 'sunlit' : null

const DOOR = FRONT_DOOR_FRAME
const DOOR_LEFT = FRONT_DOOR.along - FRONT_DOOR.width / 2
const DOOR_RIGHT = FRONT_DOOR.along + FRONT_DOOR.width / 2
const DOOR_HEAD = HOUSE.floorY + FRONT_DOOR.head
const DOOR_FRAME = [
  wallBox(FRONT_WALL, [DOOR_LEFT, DOOR_LEFT + DOOR.jamb], [HOUSE.floorY, DOOR_HEAD], 0, DOOR.depth),
  wallBox(FRONT_WALL, [DOOR_RIGHT - DOOR.jamb, DOOR_RIGHT], [HOUSE.floorY, DOOR_HEAD], 0, DOOR.depth),
  wallBox(FRONT_WALL, [DOOR_LEFT, DOOR_RIGHT], [DOOR_HEAD - DOOR.jamb, DOOR_HEAD], 0, DOOR.depth),
]
const DOOR_LEAF = [
  wallBox(FRONT_WALL, [DOOR_LEFT + DOOR.jamb, DOOR_RIGHT - DOOR.jamb], [HOUSE.floorY, DOOR_HEAD - DOOR.jamb], HOUSE.wallThickness / 2 - DOOR.inset - DOOR.leaf / 2, DOOR.leaf),
]

export function HouseShell({ windowsType, frameWear, glassWear, paintWear, coolPaint, windowGlow }: HouseShellProps) {
  // Unknown glazing draws as single: the common case in the homes we visit, and the one the work changes.
  const frame = WINDOW_FRAMES[windowsType ?? 'single']
  const { frames, glass, front } = useMemo(() => {
    const windowsIn = (walls: readonly HouseWall[]) => {
      const parts = walls.flatMap(wall => wall.openings.map(opening => windowBoxes(wall, opening, frame, HOUSE.floorY, HOUSE.wallThickness)))
      return { frames: parts.flatMap(part => part.frames), glass: parts.flatMap(part => part.glass) }
    }
    return { ...windowsIn(WALLS), front: windowsIn([FRONT_WALL]) }
  }, [frame])

  const stucco = wornColor(coolPaint ? HOME_PALETTE.paintCool : HOME_PALETTE.stucco, WEAR_LOOKS.paint.chalk, paintWear)
  const trim = wornColor(HOME_PALETTE.trim, WEAR_LOOKS.window.frame, frameWear)
  const glassColor = wornColor(HOME_PALETTE.glass, WEAR_LOOKS.window.glass, glassWear)
  const glassRoughness = wornValue(0.08, WEAR_LOOKS.window.glassRoughness, glassWear)
  const glassOpacity = Math.min(0.85, wornValue(0.4, WEAR_LOOKS.window.glassOpacity, glassWear))
  const cracks = useMemo(() => {
    const crack = (wall: HouseWall, seed: number) => stuccoCracks({ wall, face: HOUSE.wallThickness / 2, floorY: HOUSE.floorY, top: WALL_TOP_Y, perWall: WEAR_LOOKS.paint.crackCount, seed, wear: paintWear })
    return { sides: WALLS.flatMap((wall, index) => crack(wall, 11 + index)), front: crack(FRONT_WALL, 5) }
  }, [paintWear])

  return (
    <group>
      <group userData={thermalTag('sunlit')}>
        <MergedBoxes boxes={SUNLIT_STUCCO} color={stucco} castShadow receiveShadow />
      </group>
      <MergedBoxes boxes={SHADED_STUCCO} color={stucco} castShadow receiveShadow />
      {cracks.sides.length > 0 && <MergedBoxes boxes={cracks.sides} color={WEAR_LOOKS.paint.crackColor} roughness={1} />}
      <MergedBoxes boxes={frames} color={trim} radius={0.01} roughness={0.7} />
      <group userData={thermalTag('window')}>
        <MergedBoxes boxes={glass} color={glassColor} roughness={glassRoughness} opacity={glassOpacity} emissive={HOME_PALETTE.glassGlow} emissiveIntensity={windowGlow} />
      </group>
      <group userData={HOME_FADE_TAGS.complete}>
        <group userData={thermalTag(FRONT_ZONE)}>
          <MergedBoxes boxes={FRONT_STUCCO} color={stucco} castShadow receiveShadow />
          <MergedBoxes boxes={DOOR_LEAF} color={HOME_PALETTE.door} radius={0.008} roughness={0.6} castShadow />
        </group>
        <MergedBoxes boxes={DOOR_FRAME} color={HOME_PALETTE.trim} radius={0.01} roughness={0.7} />
        {cracks.front.length > 0 && <MergedBoxes boxes={cracks.front} color={WEAR_LOOKS.paint.crackColor} roughness={1} />}
        <MergedBoxes boxes={front.frames} color={trim} radius={0.01} roughness={0.7} />
        <group userData={thermalTag('window')}>
          <MergedBoxes boxes={front.glass} color={glassColor} roughness={glassRoughness} opacity={glassOpacity} emissive={HOME_PALETTE.glassGlow} emissiveIntensity={windowGlow} />
        </group>
      </group>
    </group>
  )
}
