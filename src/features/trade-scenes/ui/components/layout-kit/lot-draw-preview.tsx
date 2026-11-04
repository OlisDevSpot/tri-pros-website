'use client'

import type { BufferGeometry, Mesh } from 'three'
import type { LayoutEditorState } from '@/features/trade-scenes/lib/create-layout-editor'
import type { ResolvedLayout, TileRect } from '@/features/trade-scenes/types'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'

import { GROUND_MATERIALS, PROPOSED_KEEP } from '@/features/trade-scenes/constants/ground-materials'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { rectBetween } from '@/features/trade-scenes/lib/paint-tiles'
import { regionStripGeometry } from '@/features/trade-scenes/ui/lib/region-strip-geometry'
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

function inRect(cols: number, rect: TileRect): (i: number) => boolean {
  return (i) => {
    const c = i % cols
    const r = (i - c) / cols
    return c >= rect.c0 && c < rect.c0 + rect.cols && r >= rect.r0 && r < rect.r0 + rect.rows
  }
}

// The rectangle follows the finger in the frame loop, so a stroke's moves never re-render React. It is built as the
// region strips are, a quad per tile row on the grade: one flat plane at the centre row's height sank under the sloped
// front yard at the house end and floated at the street end, and shifted on screen as the stroke grew.
export function LotDrawPreview({ resolved }: LotDrawPreviewProps) {
  const editor = useLayoutEditorApi()
  const open = useLayoutEditor(state => state.stroke !== null)
  const color = useLayoutEditor(state => brushColor(state.brush))
  const invalidate = useThree(state => state.invalidate)
  const mesh = useRef<Mesh>(null)
  const built = useRef<{ stroke: LayoutEditorState['stroke'], resolved: ResolvedLayout, geometry: BufferGeometry } | null>(null)

  // The press's own frame can run before the mesh mounts; one more places it.
  useLayoutEffect(() => {
    if (open) {
      invalidate()
    }
  }, [open, invalidate])

  // The geometry is swapped in the frame loop, so the last one is disposed here rather than by useOwnedGeometry.
  useEffect(() => {
    const owned = built
    return () => {
      owned.current?.geometry.dispose()
      owned.current = null
    }
  }, [])

  useFrame(() => {
    const live = mesh.current
    const stroke = editor.getState().stroke
    if (!live) {
      return
    }
    live.visible = stroke !== null
    if (!stroke || (built.current?.stroke === stroke && built.current.resolved === resolved)) {
      return
    }
    const { lot } = resolved.layout
    const geometry = regionStripGeometry(lot, resolved.origin, resolved.heightAt, resolved.mask, inRect(lot.cols, rectBetween(stroke.from, stroke.to)), LIFT)
    built.current?.geometry.dispose()
    built.current = { stroke, resolved, geometry }
    live.geometry = geometry
  })

  if (!open) {
    return null
  }
  return (
    <mesh ref={mesh} visible={false} raycast={ignoreRaycast}>
      <meshBasicMaterial color={color} transparent opacity={0.35} depthWrite={false} />
    </mesh>
  )
}
