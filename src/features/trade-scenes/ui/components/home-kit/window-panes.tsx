'use client'

import type { WINDOW_FRAMES } from '@/features/trade-scenes/constants/home-geometry'
import type { PartState } from '@/features/trade-scenes/lib/part-state'
import type { BoxSpec, SystemLit, SystemPartId } from '@/features/trade-scenes/types'

import { useMemo } from 'react'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { LOOK_INSIDE_WINDOW, PART_PIECES, STEP_DEPTHS } from '@/features/trade-scenes/constants/look-inside'
import { PANE_LOOKS } from '@/features/trade-scenes/constants/system-part-looks'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { useStepPeel } from '@/features/trade-scenes/hooks/use-step-peel'
import { wornValue } from '@/features/trade-scenes/lib/part-state'
import { clipBoxes, stepCutBack } from '@/features/trade-scenes/lib/step-cut-back'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { windowBoxes } from '@/features/trade-scenes/lib/window-boxes'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'

type PieceId = keyof typeof PANE_LOOKS

interface WindowPanesProps {
  glazing: PartState
  frame: (typeof WINDOW_FRAMES)[keyof typeof WINDOW_FRAMES]
  // Windows up close; its shown pieces are the ones this glazing draws.
  lit: SystemLit
  // The rooms' light through the glass at night, as the house's other windows glow.
  glow: number
}

const { wall, opening } = LOOK_INSIDE_WINDOW
// The window's run along its wall, which its steps cut back along, and the axis across the wall, which its pieces stack on.
const ALONG = wall.run === 'z' ? 2 : 0
const ACROSS = wall.run === 'z' ? 0 : 2

const isPane = (id: PieceId) => id === 'pane' || id === 'outer-pane' || id === 'inner-pane'
// The coating and the gas read as a tint, a little glossy, and take no wear: they come only with the new window. A working number.
const TINT_ROUGHNESS = 0.2
// The house's glass, new.
const GLASS_ROUGHNESS = 0.08

// The framed window's glazing, through its face: the outer pane cut back furthest from the end toward the camera, then the
// coating and the gas, the inner pane whole, so each shows a strip. It reads the peel itself, so a drag redraws only it.
export function WindowPanes({ glazing, frame, lit, glow }: WindowPanesProps) {
  const peel = useStepPeel(lit)
  const order = useMemo(() => PART_PIECES.glazing.filter(id => lit.shown.has(id)) as PieceId[], [lit])
  const pieces = useMemo(() => {
    // Inner first, outer second, as the house stacks a double window's panes; a single window has the one.
    const glass = windowBoxes(wall, opening, frame, HOUSE.floorY, HOUSE.wallThickness).glass
    const inner = glass[0].position[ACROSS]
    const outer = glass.at(-1)!.position[ACROSS]
    const toward = Math.sign(inner - outer)
    const paneThickness = PANE_LOOKS['outer-pane'].thickness
    const across: Record<PieceId, number> = {
      'pane': inner,
      'outer-pane': outer,
      'inner-pane': inner,
      'low-e': outer + toward * (paneThickness + PANE_LOOKS['low-e'].thickness) / 2,
      'argon': (inner + outer) / 2,
      'air-gap': (inner + outer) / 2,
    }
    const end = glass[0].position[ALONG] + glass[0].size[ALONG] / 2
    return order.map((id, index): { id: SystemPartId, boxes: BoxSpec[] } => {
      const size = [...glass[0].size] as [number, number, number]
      const position = [...glass[0].position] as [number, number, number]
      size[ACROSS] = PANE_LOOKS[id].thickness
      position[ACROSS] = across[id]
      return { id, boxes: clipBoxes([{ size, position }], ALONG, -Infinity, end - stepCutBack(index, order.length, peel, STEP_DEPTHS.windows)) }
    })
  }, [frame, order, peel])

  const roughness = wornValue(GLASS_ROUGHNESS, WEAR_LOOKS.window.glassRoughness, glazing.wear)
  return (
    <>
      {pieces.map(({ id, boxes }) => {
        const look = PANE_LOOKS[id as PieceId]
        const pane = isPane(id as PieceId)
        return (
          <group key={id} userData={systemPartTag(id)}>
            <MergedBoxes
              boxes={boxes}
              color={pane ? wornColor(look.color, WEAR_LOOKS.window.glass, glazing.wear) : look.color}
              roughness={pane ? roughness : TINT_ROUGHNESS}
              opacity={pane ? Math.min(0.85, wornValue(look.opacity, WEAR_LOOKS.window.glassOpacity, glazing.wear)) : look.opacity}
              emissive={pane ? HOME_PALETTE.glassGlow : undefined}
              emissiveIntensity={pane ? glow : 0}
            />
          </group>
        )
      })}
    </>
  )
}
