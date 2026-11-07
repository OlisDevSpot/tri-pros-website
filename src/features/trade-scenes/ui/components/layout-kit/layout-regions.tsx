'use client'

import type { BufferGeometry, CanvasTexture } from 'three'
import type { GroundStripKey } from '@/features/trade-scenes/lib/shown-ground'
import type { GroundLayer, GroundMaterialId, LotLayout, ResolvedLayout, WeatherSky } from '@/features/trade-scenes/types'
import type { Wear } from '@/shared/modules/construction/core/constants/enums'

import { useEffect, useMemo } from 'react'

import { GROUND_MATERIAL_INDEX, GROUND_MATERIALS, GROUND_WEAR_INDEX } from '@/features/trade-scenes/constants/ground-materials'
import { GROUND_WEAR_LOOKS, WORN_LAWN_RAISE } from '@/features/trade-scenes/constants/ground-wear-looks'
import { LOT_PALETTE } from '@/features/trade-scenes/constants/home-lot'
import { WEAR_AMOUNT } from '@/features/trade-scenes/constants/wear-looks'
import { drawnWear, groundStripKeys, shownGround } from '@/features/trade-scenes/lib/shown-ground'
import { createWearTexture } from '@/features/trade-scenes/ui/lib/create-wear-texture'
import { regionStripGeometry } from '@/features/trade-scenes/ui/lib/region-strip-geometry'
import { wornColor } from '@/features/trade-scenes/ui/lib/worn-color'
import { ignoreRaycast } from '@/shared/components/scene/lib/ignore-raycast'

interface LayoutRegionsProps {
  lot: LotLayout
  resolved: ResolvedLayout
  layer: GroundLayer
  ground: WeatherSky['ground']
}

type WornStep = keyof typeof GROUND_WEAR_LOOKS.lawn

interface RegionStrip extends GroundStripKey {
  key: string
  geometry: BufferGeometry
}

const isWornStep = (wear: Wear | null): wear is WornStep => wear === 'fair' || wear === 'worn' || wear === 'failing'

function textureKey(material: GroundMaterialId, wear: Wear | null): string | null {
  const look = GROUND_MATERIALS[material].wearLook
  return (look === 'lawn' || look === 'paving') && isWornStep(wear) ? `${look}/${wear}/${GROUND_MATERIALS[material].look.color}` : null
}

// Good, and ground that does not wear, keep the material's own look. A worn lawn takes the weather's tint as the lawn
// under it does; paving and loose ground take none, as their Good strips beside them take none. A textured strip leaves
// its colour white so the texture shows as drawn.
function stripLook(material: GroundMaterialId, wear: Wear | null, ground: WeatherSky['ground'], map: CanvasTexture | undefined) {
  const { wearLook, look } = GROUND_MATERIALS[material]
  if (wearLook === null || !isWornStep(wear)) {
    return { color: look.color, roughness: look.roughness }
  }
  if (wearLook === 'lawn') {
    return { map, color: ground.color, roughness: ground.roughness }
  }
  if (wearLook === 'paving') {
    return { map, roughness: look.roughness }
  }
  const { tint, mix } = GROUND_WEAR_LOOKS.loose[wear]
  return { color: wornColor(look.color, LOT_PALETTE[tint], mix * WEAR_AMOUNT.worn), roughness: look.roughness }
}

// Sod at Good is the ground strip itself, so only the other ground lies on it. A double-tap passes through the strips to
// the ground.
export function LayoutRegions({ lot, resolved, layer, ground }: LayoutRegionsProps) {
  const strips = useMemo<RegionStrip[]>(() => {
    const { origin, heightAt, mask } = resolved
    return groundStripKeys(lot, layer, mask).map(({ material, wear }) => {
      const value = GROUND_MATERIAL_INDEX[material]
      const wearValue = wear === null ? 0 : GROUND_WEAR_INDEX[wear]
      const picks = (i: number) => {
        const shown = shownGround(lot, layer, i)
        return shown.material === value && drawnWear(material, shown.wear) === wearValue
      }
      const raise = GROUND_MATERIALS[material].wearLook === 'lawn' ? WORN_LAWN_RAISE : GROUND_MATERIALS[material].look.raise
      return { key: `${material}:${wear}`, material, wear, geometry: regionStripGeometry(lot, origin, heightAt, mask, picks, raise) }
    })
  }, [lot, resolved, layer])
  // R3F leaves a geometry passed as a prop alone, so every strip of a superseded set is disposed here.
  useEffect(() => () => strips.forEach(strip => strip.geometry.dispose()), [strips])

  // Keyed on the set of textures the strips need, so a stroke that keeps the same wear steps redraws no canvas.
  const wanted = [...new Set(strips.map(({ material, wear }) => textureKey(material, wear)).filter(key => key !== null))].join('|')
  const textures = useMemo(() => new Map<string, CanvasTexture>(wanted === ''
    ? []
    : wanted.split('|').map((key) => {
        const [look, wear, colour] = key.split('/') as ['lawn' | 'paving', WornStep, string]
        return [key, createWearTexture(look, wear, colour)]
      })), [wanted])
  useEffect(() => () => textures.forEach(texture => texture.dispose()), [textures])

  return (
    <group>
      {strips.map(({ key, material, wear, geometry }) => (
        <mesh key={key} geometry={geometry} receiveShadow raycast={ignoreRaycast}>
          <meshStandardMaterial {...stripLook(material, wear, ground, textures.get(textureKey(material, wear) ?? ''))} />
        </mesh>
      ))}
    </group>
  )
}
