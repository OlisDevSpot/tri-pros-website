'use client'

import type { Mesh } from 'three'
import type { LayoutEditorState } from '@/features/trade-scenes/lib/create-layout-editor'
import type { ResolvedLayout } from '@/features/trade-scenes/types'

import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { PlaneGeometry } from 'three'

import { GROUND_MATERIALS, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { rectBetween } from '@/features/trade-scenes/lib/paint-tiles'
import { worldRectOf } from '@/features/trade-scenes/lib/tile-at'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'
import { ignoreRaycast } from '@/shared/components/scene/lib/ignore-raycast'

interface LotDrawPreviewProps {
  resolved: ResolvedLayout
}

const LIFT = 0.05
const NEUTRAL = '#ffffff'

function brushColor({ existing, proposed }: LayoutEditorState['brush']): string {
  if (existing !== null) {
    return GROUND_MATERIALS[existing].look.color
  }
  return proposed !== null && proposed !== PROPOSED_KEEP ? GROUND_MATERIALS[proposed].look.color : NEUTRAL
}

// The rectangle follows the finger in the frame loop, so a stroke's moves never re-render React.
export function LotDrawPreview({ resolved }: LotDrawPreviewProps) {
  const editor = useLayoutEditorApi()
  const open = useLayoutEditor(state => state.stroke !== null)
  const color = useLayoutEditor(state => brushColor(state.brush))
  const invalidate = useThree(state => state.invalidate)
  const mesh = useRef<Mesh>(null)
  const geometry = useOwnedGeometry(() => new PlaneGeometry(1, 1).rotateX(-Math.PI / 2), [])

  // The press's own frame can run before the plane mounts; one more places it.
  useLayoutEffect(() => {
    if (open) {
      invalidate()
    }
  }, [open, invalidate])

  useFrame(() => {
    const live = mesh.current
    const stroke = editor.getState().stroke
    if (!live) {
      return
    }
    live.visible = stroke !== null
    if (!stroke) {
      return
    }
    const { x0, x1, z0, z1 } = worldRectOf(resolved.origin, rectBetween(stroke.from, stroke.to))
    const z = (z0 + z1) / 2
    live.position.set((x0 + x1) / 2, resolved.heightAt(z) + LIFT, z)
    live.scale.set(x1 - x0, 1, z1 - z0)
  })

  if (!open) {
    return null
  }
  return (
    <mesh ref={mesh} geometry={geometry} visible={false} raycast={ignoreRaycast}>
      <meshBasicMaterial color={color} transparent opacity={0.35} depthWrite={false} />
    </mesh>
  )
}
