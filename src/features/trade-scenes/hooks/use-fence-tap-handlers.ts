'use client'

import type { ThreeElements, ThreeEvent } from '@react-three/fiber'
import type { ResolvedLayout } from '@/features/trade-scenes/types'

import { useThree } from '@react-three/fiber'
import { useCallback, useMemo } from 'react'

import { FENCE_MESH_TAP_SHARE } from '@/features/trade-scenes/constants/layout-grid'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { fenceCellNear } from '@/features/trade-scenes/lib/fence-stroke'
import { fenceLineAt } from '@/features/trade-scenes/lib/lot-fences'
import { SCENE_GESTURES } from '@/shared/components/scene/constants/scene-gestures'
import { isDoubleTapStop } from '@/shared/components/scene/lib/is-double-tap-stop'

// A click, not a press: the press is the camera's to orbit with, and a click whose press travelled was that orbit.
export function useFenceTapHandlers(resolved: ResolvedLayout): Pick<ThreeElements['group'], 'onClick'> | null {
  const mode = useLayoutEditor(state => state.mode)
  const editor = useLayoutEditorApi()
  const scene = useThree(state => state.scene)
  const raycaster = useThree(state => state.raycaster)

  const onClick = useCallback((event: ThreeEvent<MouseEvent>) => {
    if (event.delta > SCENE_GESTURES.pressTravelPx.touch) {
      return
    }
    // R3F raycasts only meshes with handlers, so a fence behind the house would take a tap on the roof.
    raycaster.setFromCamera(event.pointer, event.camera)
    const nearest = raycaster.intersectObjects(scene.children, true).find(hit => isDoubleTapStop(hit.object, hit.face?.materialIndex) === 'stop')
    if (nearest?.object !== event.object) {
      return
    }
    const { origin, layout } = resolved
    // The hit lands on a board's face or a wall's top, up to half a tile off the grid line the fence stands on.
    const near = fenceCellNear(origin, layout.lot, event.point.x, event.point.z, layout.tile * FENCE_MESH_TAP_SHARE)
    const line = near && fenceLineAt(resolved.fences, near.axis, near.line, near.cell)
    if (!line) {
      return
    }
    event.stopPropagation()
    editor.setState({ selected: { type: 'fence', id: line.id } })
  }, [resolved, editor, scene, raycaster])

  return useMemo(() => mode === 'draw' ? { onClick } : null, [mode, onClick])
}
