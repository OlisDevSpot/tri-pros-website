'use client'

import type { ThreeEvent } from '@react-three/fiber'
import type { Vector3 } from 'three'
import type { ResolvedLayout, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { GroundHandlers } from '@/features/trade-scenes/ui/components/layout-kit/layout-ground'

import { useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'

import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { applyStroke, commitLayout } from '@/features/trade-scenes/lib/create-layout-editor'
import { regionAt } from '@/features/trade-scenes/lib/lot-regions'
import { rectBetween } from '@/features/trade-scenes/lib/paint-tiles'
import { tileAt } from '@/features/trade-scenes/lib/tile-at'
import { useSceneCameraApi } from '@/shared/components/scene/contexts/scene-camera-context'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { setSceneCameraDrawing } from '@/shared/components/scene/lib/create-scene-camera'
import { isDoubleTapStop } from '@/shared/components/scene/lib/is-double-tap-stop'

interface OpenStroke {
  pointerId: number
  target: Element
  // A captured pointer whose ray misses the ground is handed the press's own hit again, point and all.
  downPoint: Vector3
  detach: () => void
}

export function useLotDrawHandlers(resolved: ResolvedLayout): GroundHandlers | null {
  const mode = useLayoutEditor(state => state.mode)
  const brush = useLayoutEditor(state => state.brush)
  const editor = useLayoutEditorApi()
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const camera = useSceneCameraApi()
  const invalidate = useThree(state => state.invalidate)
  const scene = useThree(state => state.scene)
  const raycaster = useThree(state => state.raycaster)
  const open = useRef<OpenStroke | null>(null)

  const closeStroke = useCallback(() => {
    const active = open.current
    if (!active) {
      return null
    }
    open.current = null
    active.detach()
    if (active.target.hasPointerCapture(active.pointerId)) {
      active.target.releasePointerCapture(active.pointerId)
    }
    setSceneCameraDrawing(camera, false)
    const { stroke } = editor.getState()
    editor.setState({ stroke: null })
    invalidate()
    return stroke
  }, [camera, editor, invalidate])

  // Leaving draw mode, or the lot unmounting, mid-stroke must still hand the camera back.
  useEffect(() => {
    if (mode !== 'draw') {
      return
    }
    return () => {
      closeStroke()
    }
  }, [mode, closeStroke])

  const onPointerDown = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!event.isPrimary || event.button !== 0 || open.current) {
      return
    }
    // R3F raycasts only meshes with handlers, so the house never stands between the finger and the ground: a press on a
    // wall or the roof would paint ground the user cannot see. It orbits instead, as it does outside draw mode.
    raycaster.setFromCamera(event.pointer, event.camera)
    const nearest = raycaster.intersectObjects(scene.children, true).find(hit => isDoubleTapStop(hit.object, hit.face?.materialIndex) === 'stop')
    if (nearest?.object !== event.object) {
      return
    }
    const tile = tileAt(resolved.origin, resolved.layout.lot, event.point.x, event.point.z)
    if (!tile) {
      return
    }
    event.stopPropagation()
    const target = event.target as Element
    target.setPointerCapture(event.pointerId)
    const doc = (event.nativeEvent.target as Node | null)?.ownerDocument ?? document
    const { pointerId } = event
    // With touch-action none a pinch fires no pointercancel, and a second finger off the ground never reaches this mesh;
    // R3F forwards no pointercancel to a mesh either, so the document hears both.
    const onSecond = (native: PointerEvent) => {
      if (!native.isPrimary) {
        closeStroke()
      }
    }
    const onCancel = (native: PointerEvent) => {
      if (native.pointerId === pointerId) {
        closeStroke()
      }
    }
    doc.addEventListener('pointerdown', onSecond, true)
    doc.addEventListener('pointercancel', onCancel, true)
    open.current = {
      pointerId,
      target,
      downPoint: event.point,
      detach: () => {
        doc.removeEventListener('pointerdown', onSecond, true)
        doc.removeEventListener('pointercancel', onCancel, true)
      },
    }
    setSceneCameraDrawing(camera, true)
    editor.setState({ stroke: { from: tile, to: tile } })
    invalidate()
  }, [resolved, scene, raycaster, camera, editor, invalidate, closeStroke])

  const onPointerMove = useCallback((event: ThreeEvent<PointerEvent>) => {
    const active = open.current
    const stroke = editor.getState().stroke
    if (!active || !stroke || !event.isPrimary || event.pointerId !== active.pointerId) {
      return
    }
    event.stopPropagation()
    if (event.point === active.downPoint) {
      return
    }
    const tile = tileAt(resolved.origin, resolved.layout.lot, event.point.x, event.point.z)
    if (!tile || (tile[0] === stroke.to[0] && tile[1] === stroke.to[1])) {
      return
    }
    editor.setState({ stroke: { from: stroke.from, to: tile } })
    invalidate()
  }, [resolved, editor, invalidate])

  const onPointerUp = useCallback((event: ThreeEvent<PointerEvent>) => {
    const active = open.current
    if (!active || !event.isPrimary || event.pointerId !== active.pointerId) {
      return
    }
    event.stopPropagation()
    const stroke = closeStroke()
    if (!stroke) {
      return
    }
    const { from, to } = stroke
    if (from[0] === to[0] && from[1] === to[1]) {
      editor.setState({ selected: regionAt(resolved.regions, resolved.layout.lot, resolved.mask, from[0], from[1])?.id ?? null })
      return
    }
    commitLayout(inputs, editor, applyStroke(inputs.getState().layout, rectBetween(from, to), brush))
  }, [resolved, brush, editor, inputs, closeStroke])

  const onPointerCancel = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (open.current?.pointerId === event.pointerId) {
      closeStroke()
    }
  }, [closeStroke])

  return useMemo(
    () => mode === 'draw' ? { onPointerDown, onPointerMove, onPointerUp, onPointerCancel } : null,
    [mode, onPointerDown, onPointerMove, onPointerUp, onPointerCancel],
  )
}
