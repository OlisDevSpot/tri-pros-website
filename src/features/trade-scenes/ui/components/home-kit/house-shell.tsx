'use client'

import type { ThreeEvent } from '@react-three/fiber'
import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { HouseWall, PaintLook, StainBoxes, SystemLit, WallOpening } from '@/features/trade-scenes/types'
import type { GlassLook } from '@/features/trade-scenes/ui/lib/glass-look'
import type { WallSkinSpec } from '@/features/trade-scenes/ui/lib/wall-skin-geometry'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { useMemo } from 'react'

import { HOME_FADE_TAGS } from '@/features/trade-scenes/constants/home-fades'
import { FRONT_CORNERS, FRONT_OPENINGS, FRONT_WALL, HOUSE, HOUSE_WALLS, SIDE_SKIN_FROM, WALL_TOP_Y, WINDOW_FRAMES } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { LOOK_INSIDE_WALL, LOOK_INSIDE_WINDOW } from '@/features/trade-scenes/constants/look-inside'
import { PAINT_WEAR_SHARE, PEELING_SEEDS } from '@/features/trade-scenes/constants/paint-wear'
import { FRAME_LOOKS, ORIGINAL_FRAME_LOOK } from '@/features/trade-scenes/constants/system-part-looks'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { facesSummerSun } from '@/features/trade-scenes/lib/faces-summer-sun'
import { FRONT_DOOR_BOXES } from '@/features/trade-scenes/lib/front-door-boxes'
import { marksInOpening } from '@/features/trade-scenes/lib/marks-in-opening'
import { doorFramePeeling, peelingMarks, wallPeeling } from '@/features/trade-scenes/lib/paint-peeling'
import { FRONT_STAIN_WALL, paintedSurfaceStains, STAIN_WALLS, surfaceStainLists } from '@/features/trade-scenes/lib/painted-surface-stains'
import { wornShare } from '@/features/trade-scenes/lib/part-state'
import { sillDirt, splashBand } from '@/features/trade-scenes/lib/stain-boxes'
import { stuccoCracks } from '@/features/trade-scenes/lib/stucco-cracks'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { thermalTag } from '@/features/trade-scenes/lib/thermal-tag'
import { windowBoxes } from '@/features/trade-scenes/lib/window-boxes'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { PaintMarks } from '@/features/trade-scenes/ui/components/home-kit/paint-marks'
import { PaintStains } from '@/features/trade-scenes/ui/components/home-kit/paint-stains'
import { WallSkin } from '@/features/trade-scenes/ui/components/home-kit/wall-skin'
import { WallSteps } from '@/features/trade-scenes/ui/components/home-kit/wall-steps'
import { WindowPanes } from '@/features/trade-scenes/ui/components/home-kit/window-panes'
import { WindowSeals } from '@/features/trade-scenes/ui/components/home-kit/window-seals'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

interface HouseShellProps {
  glazing: PartState
  // The glass as drawn: the window's own, or the build's dark Low-E.
  glass: GlassLook
  frame: PartState
  paint: PaintLook
  roofForm: RoofForm
  windowGlow: number
  thermal: boolean
  // The system up close, held while its steps ease shut; windows opens the window its view frames into its system parts, and
  // walls opens the patch of the left wall its Look inside view frames.
  lit: SystemLit | null
  // A tap on any window's glass or frame asks which systems are there.
  onWindowTap: (event: ThreeEvent<MouseEvent>) => void
  // A tap on the stucco, its corners or its paint's wear asks which systems are there; the glass and frame take theirs first.
  onWallTap: (event: ThreeEvent<MouseEvent>) => void
}

const WALLS = Object.values(HOUSE_WALLS)
const SUNLIT_WALLS = WALLS.filter(wall => facesSummerSun(wall.run === 'z' ? wall.outward : 0, wall.run === 'x' ? wall.outward : 0))
const SHADED_WALLS = WALLS.filter(wall => !SUNLIT_WALLS.includes(wall))
const STUCCO_THICKNESS = HOUSE.wallThickness - HOUSE.paintThickness

const STUCCO_BOTTOM = HOUSE.floorY - HOUSE.floorThickness

const { wall: OPENED_WALL, opening: WALL_PATCH } = LOOK_INSIDE_WALL
const OPENED_WALL_OPENINGS = [...OPENED_WALL.openings, WALL_PATCH]

// The stucco skin of the back and side walls; Partly open leaves the front wall off so the rooms open toward the camera like
// a dollhouse. It stops at the floor's underside on either foundation, and the slab edge or the vented skirt shows below it.
// `opened` holds the left wall open at the patch the walls' Look inside view frames, which its system parts fill.
function stuccoSkins(walls: readonly HouseWall[], opened: boolean): WallSkinSpec[] {
  return walls.map(wall => ({
    wall,
    ...(opened && wall === OPENED_WALL ? { openings: OPENED_WALL_OPENINGS } : {}),
    slice: {
      from: wall.run === 'z' ? SIDE_SKIN_FROM : wall.from,
      to: wall.to,
      offset: HOUSE.paintThickness / 2,
      thickness: STUCCO_THICKNESS,
      bottom: STUCCO_BOTTOM,
      top: WALL_TOP_Y,
      floorY: HOUSE.floorY,
    },
  }))
}

// Split by the summer sun, so the thermal camera can warm the walls the afternoon light falls on.
const STUCCO = {
  whole: { sunlit: stuccoSkins(SUNLIT_WALLS, false), shaded: stuccoSkins(SHADED_WALLS, false) },
  opened: { sunlit: stuccoSkins(SUNLIT_WALLS, true), shaded: stuccoSkins(SHADED_WALLS, true) },
} as const
// Each front corner reads as its side wall does.
const cornersOf = (walls: readonly HouseWall[]) => FRONT_CORNERS.filter(box => walls.some(wall => wall.run === 'z' && Math.sign(wall.line) === Math.sign(box.position[0])))
const SUNLIT_CORNERS = cornersOf(SUNLIT_WALLS)
const SHADED_CORNERS = cornersOf(SHADED_WALLS)

// Drawn full thickness in stucco with no room paint on its inside face: the inside only shows through the glass.
const FRONT_STUCCO: WallSkinSpec[] = [{
  wall: FRONT_WALL,
  slice: { from: FRONT_WALL.from, to: FRONT_WALL.to, offset: 0, thickness: HOUSE.wallThickness, bottom: STUCCO_BOTTOM, top: WALL_TOP_Y, floorY: HOUSE.floorY },
  openings: FRONT_OPENINGS,
}]
const FRONT_ZONE = facesSummerSun(0, FRONT_WALL.outward) ? 'sunlit' : null

export function HouseShell({ glazing, glass: glassLook, frame: framePart, paint, roofForm, windowGlow, thermal, lit, onWindowTap, onWallTap }: HouseShellProps) {
  // Unknown glazing draws as single: the common case in the homes we visit, and the one the work changes.
  const double = glazing.material === 'double-pane'
  const frame = WINDOW_FRAMES[double ? 'double' : 'single']
  const opened = lit !== null && lit.system === 'windows' ? lit : null
  const wallOpened = lit !== null && lit.system === 'walls' ? lit : null
  const holding = wallOpened !== null
  const { frames, glass, unframedGlass, front } = useMemo(() => {
    const windowsIn = (walls: readonly HouseWall[]) => {
      const parts = walls.flatMap(wall => wall.openings.map(opening => ({ opening, ...windowBoxes(wall, opening, frame, HOUSE.floorY, HOUSE.wallThickness) })))
      return {
        frames: parts.flatMap(part => part.frames),
        glass: parts.flatMap(part => part.glass),
        // Up close the framed window's glazing is drawn as its system parts instead.
        unframedGlass: parts.filter(part => part.opening !== LOOK_INSIDE_WINDOW.opening).flatMap(part => part.glass),
      }
    }
    return { ...windowsIn(WALLS), front: windowsIn([FRONT_WALL]) }
  }, [frame])

  const stucco = paint.color
  const frameLook = FRAME_LOOKS[framePart.material === 'vinyl-frame' ? 'vinyl' : ORIGINAL_FRAME_LOOK[double ? 'double-pane' : 'single-pane']]
  const trim = wornColor(frameLook.color, WEAR_LOOKS.window.frame, framePart.wear)
  const crackShare = PAINT_WEAR_SHARE[paint.paintWear.cracks]
  const stainShare = PAINT_WEAR_SHARE[paint.paintWear.stains]
  const fadeShare = wornShare(paint.wear)
  const peelingShare = PAINT_WEAR_SHARE[paint.paintWear.peeling]
  // Each kind is placed on its own level, so a change to one leaves the others' placing alone.
  const cracks = useMemo(() => {
    const crack = (wall: HouseWall, seed: number, openings = wall.openings) => stuccoCracks({ wall, face: HOUSE.wallThickness / 2, floorY: HOUSE.floorY, top: WALL_TOP_Y, perWall: WEAR_LOOKS.paint.crackCount, seed, share: crackShare, openings })
    return { sides: WALLS.flatMap((wall, index) => crack(wall, 11 + index)), front: crack(FRONT_WALL, 5, FRONT_OPENINGS) }
  }, [crackShare])
  // The sills' dirt is the same at every level but None.
  const dirty = stainShare > 0
  const dirt = useMemo(() => {
    const on = (walls: readonly HouseWall[]) => walls.flatMap(wall => sillDirt(wall, HOUSE.floorY, HOUSE.wallThickness, dirty ? 1 : 0))
    return { sides: on(WALLS), front: on([FRONT_WALL]) }
  }, [dirty])
  const peeling = useMemo(() => ({
    sides: STAIN_WALLS.map(({ side, wall }) => wallPeeling(wall, HOUSE.floorY, STUCCO_BOTTOM, peelingShare, PEELING_SEEDS.house[side])),
    front: wallPeeling(FRONT_STAIN_WALL, HOUSE.floorY, STUCCO_BOTTOM, peelingShare, PEELING_SEEDS.house.front, FRONT_OPENINGS),
    door: doorFramePeeling(peelingShare, PEELING_SEEDS.door),
  }), [peelingShare])
  const marks = useMemo(() => {
    const { crackColor, sillDirt: dirtColor, peeling: look } = WEAR_LOOKS.paint
    return {
      sides: [{ boxes: cracks.sides, color: crackColor }, { boxes: dirt.sides, color: dirtColor }, ...peelingMarks(peeling.sides, look.bareStucco)],
      // The door frame stands in the front wall's fade group, so its peeling joins the wall's one draw.
      front: [
        { boxes: cracks.front, color: crackColor },
        { boxes: dirt.front, color: dirtColor },
        ...peelingMarks([peeling.front], look.bareStucco),
        ...peelingMarks([peeling.door], look.bareWood),
      ],
    }
  }, [cracks, dirt, peeling])
  const stains = useMemo(() => {
    const look = WEAR_LOOKS.paint
    const splash = (walls: readonly HouseWall[], openings?: readonly WallOpening[]): StainBoxes[] => [
      { cell: 'splash', boxes: walls.flatMap(wall => splashBand(wall, STUCCO_BOTTOM, stainShare, openings ?? (holding && wall.line === OPENED_WALL.line && wall.run === OPENED_WALL.run ? OPENED_WALL_OPENINGS : wall.openings))), color: look.splashColor, alpha: Math.min(1, look.splashAlpha * stainShare) },
    ]
    const { sides, front } = paintedSurfaceStains(roofForm, stainShare, fadeShare).walls
    return {
      sides: surfaceStainLists(sides, stainShare, fadeShare),
      front: surfaceStainLists(front, stainShare, fadeShare),
      sidesSplash: splash(STAIN_WALLS.map(({ wall }) => wall)),
      frontSplash: splash([FRONT_STAIN_WALL], FRONT_OPENINGS),
    }
  }, [roofForm, stainShare, fadeShare, holding])
  // Held open, the paint's wear over the patch goes onto the patch's own paint, so none floats over the hole.
  const sideWear = useMemo(() => holding
    ? { marks: marksInOpening(marks.sides, OPENED_WALL, WALL_PATCH), stains: marksInOpening(stains.sides, OPENED_WALL, WALL_PATCH) }
    : { marks: { outside: marks.sides, inside: [] }, stains: { outside: stains.sides, inside: [] } }, [marks, stains, holding])
  const skins = STUCCO[holding ? 'opened' : 'whole']

  return (
    <group>
      <group onClick={onWallTap} userData={systemPartTag('paint')}>
        <group userData={thermalTag('sunlit')}>
          <WallSkin skins={skins.sunlit} color={stucco} castShadow receiveShadow />
        </group>
        <WallSkin skins={skins.shaded} color={stucco} castShadow receiveShadow />
        <PaintMarks lists={sideWear.marks.outside} thermal={thermal} />
        <PaintStains lists={sideWear.stains.outside} thermal={thermal} />
      </group>
      {wallOpened !== null && <WallSteps paint={paint} lit={wallOpened} marks={sideWear.marks.inside} stains={sideWear.stains.inside} thermal={thermal} />}
      {/* On a raised home the wall's foot stands on the painted skirt, which carries the band at grade instead. */}
      <group userData={HOME_FADE_TAGS.slab}>
        <PaintStains lists={stains.sidesSplash} thermal={thermal} />
      </group>
      <group onClick={onWindowTap} userData={systemPartTag('frame')}>
        <MergedBoxes boxes={frames} color={trim} radius={0.01} roughness={frameLook.roughness} metalness={frameLook.metalness} />
        {opened !== null && <WindowSeals frame={framePart} depth={frame.depth} lit={opened} />}
      </group>
      <group userData={thermalTag('window')}>
        <group onClick={onWindowTap} userData={systemPartTag('glazing')}>
          <MergedBoxes boxes={opened === null ? glass : unframedGlass} color={glassLook.color} roughness={glassLook.roughness} opacity={glassLook.opacity} emissive={HOME_PALETTE.glassGlow} emissiveIntensity={windowGlow} />
          {opened !== null && <WindowPanes glass={glassLook} frame={frame} lit={opened} glow={windowGlow} />}
        </group>
      </group>
      <group userData={HOME_FADE_TAGS.complete}>
        <group onClick={onWallTap} userData={systemPartTag('paint')}>
          <group userData={thermalTag('sunlit')}>
            <MergedBoxes boxes={SUNLIT_CORNERS} color={stucco} castShadow receiveShadow />
          </group>
          <MergedBoxes boxes={SHADED_CORNERS} color={stucco} castShadow receiveShadow />
          <group userData={thermalTag(FRONT_ZONE)}>
            <WallSkin skins={FRONT_STUCCO} color={stucco} castShadow receiveShadow />
            <MergedBoxes boxes={FRONT_DOOR_BOXES.leaf} color={HOME_PALETTE.door} radius={0.008} roughness={0.6} castShadow />
          </group>
          <MergedBoxes boxes={FRONT_DOOR_BOXES.frame} color={HOME_PALETTE.trim} radius={0.01} roughness={0.7} />
          <PaintMarks lists={marks.front} thermal={thermal} />
          <PaintStains lists={stains.front} thermal={thermal} />
        </group>
        <group userData={HOME_FADE_TAGS.slab}>
          <PaintStains lists={stains.frontSplash} thermal={thermal} />
        </group>
        <group onClick={onWindowTap} userData={systemPartTag('frame')}>
          <MergedBoxes boxes={front.frames} color={trim} radius={0.01} roughness={frameLook.roughness} metalness={frameLook.metalness} />
        </group>
        <group userData={thermalTag('window')}>
          <group onClick={onWindowTap} userData={systemPartTag('glazing')}>
            <MergedBoxes boxes={front.glass} color={glassLook.color} roughness={glassLook.roughness} opacity={glassLook.opacity} emissive={HOME_PALETTE.glassGlow} emissiveIntensity={windowGlow} />
          </group>
        </group>
      </group>
    </group>
  )
}
