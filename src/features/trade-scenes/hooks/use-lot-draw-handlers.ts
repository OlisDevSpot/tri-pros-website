'use client'

import type { ThreeEvent } from '@react-three/fiber'
import type { Vector3 } from 'three'
import type { EditorSelection, EditorStroke } from '@/features/trade-scenes/lib/create-layout-editor'
import type { ResolvedLayout, TradeSceneInputs } from '@/features/trade-scenes/types'
import type { GroundHandlers } from '@/features/trade-scenes/ui/components/layout-kit/layout-ground'

import { useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'

import { LINE_TAP_SHARE } from '@/features/trade-scenes/constants/layout-grid'
import { useLayoutEditor, useLayoutEditorApi } from '@/features/trade-scenes/contexts/layout-editor-context'
import { applyFenceStroke, applyStroke, commitLayout } from '@/features/trade-scenes/lib/create-layout-editor'
import { fenceCellNear, lineRangeBetween } from '@/features/trade-scenes/lib/fence-stroke'
import { fenceLineAt } from '@/features/trade-scenes/lib/lot-fences'
import { regionAt } from '@/features/trade-scenes/lib/lot-regions'
import { rectBetween } from '@/features/trade-scenes/lib/paint-tiles'
import { tileAt, vertexAt } from '@/features/trade-scenes/lib/tile-at'
import { useSceneCameraApi } from '@/shared/components/scene/contexts/scene-camera-context'
import { useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { setSceneCameraDrawing } from '@/shared/components/scene/lib/create-scene-camera'
import { isDoubleTapStop } from '@/shared/components/scene/lib/is-double-tap-stop'

interface OpenStroke {
  pointerId: number
  target: Element
  // A captured pointer whose ray misses the ground is handed the press's own hit again, point and all.
  downPoint: Vector3
  // A fence tap that finds no fence line selects the region under the press, which a vertex cannot name.
  downTile: readonly [col: number, row: number] | null
  // Keeps the camera drawing past a cancel until every finger is up, then hands it back.
  hold: () => void
  detach: () => void
}

export function useLotDrawHandlers(resolved: ResolvedLayout): GroundHandlers | null {
  const mode = useLayoutEditor(state => state.mode)
  const tool = useLayoutEditor(state => state.tool)
  const brush = useLayoutEditor(state => state.brush)
  const fenceBrush = useLayoutEditor(state => state.fenceBrush)
  const editor = useLayoutEditorApi()
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const camera = useSceneCameraApi()
  const invalidate = useThree(state => state.invalidate)
  const scene = useThree(state => state.scene)
  const raycaster = useThree(state => state.raycaster)
  const open = useRef<OpenStroke | null>(null)
  const held = useRef<(() => void) | null>(null)

  const closeStroke = useCallback((holdCamera = false) => {
    const active = open.current
    if (!active) {
      return null
    }
    open.current = null
    if (active.target.hasPointerCapture(active.pointerId)) {
      active.target.releasePointerCapture(active.pointerId)
    }
    if (holdCamera) {
      active.hold()
    }
    else {
      active.detach()
      setSceneCameraDrawing(camera, false)
    }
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
      held.current?.()
    }
  }, [mode, closeStroke])

  const onPointerDown = useCallback((event: ThreeEvent<PointerEvent>) => {
    if (!event.isPrimary || event.button !== 0 || open.current || held.current) {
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
    const vertex = vertexAt(resolved.origin, resolved.layout.lot, event.point.x, event.point.z)
    const stroke: EditorStroke | null = tool === 'fence' ? vertex && { tool, from: vertex, to: vertex } : tile && { tool, from: tile, to: tile }
    if (!stroke) {
      return
    }
    event.stopPropagation()
    const target = event.target as Element
    target.setPointerCapture(event.pointerId)
    const doc = (event.nativeEvent.target as Node | null)?.ownerDocument ?? document
    const { pointerId } = event
    // With touch-action none a pinch fires no pointercancel, and a second finger off the ground never reaches this mesh;
    // R3F forwards no pointercancel to a mesh either, so the document hears both.
    // OrbitControls never saw the first finger (it was off while drawing), and three's touch move does not skip pointers
    // it is not tracking: handed back mid-pinch, it would rotate by the gap between the fingers on every move. So after a
    // cancel the camera stays off until the last finger lifts.
    const down = new Set([pointerId])
    const listening = new AbortController()
    const detach = () => listening.abort()
    const release = () => {
      held.current = null
      detach()
      setSceneCameraDrawing(camera, false)
      invalidate()
    }
    const onDown = (native: PointerEvent) => {
      down.add(native.pointerId)
      if (!native.isPrimary) {
        closeStroke(true)
      }
    }
    const onLift = (native: PointerEvent) => {
      down.delete(native.pointerId)
      if (native.type === 'pointercancel' && native.pointerId === pointerId) {
        closeStroke(true)
      }
      if (held.current && down.size === 0) {
        release()
      }
    }
    const options = { capture: true, signal: listening.signal }
    doc.addEventListener('pointerdown', onDown, options)
    doc.addEventListener('pointerup', onLift, options)
    doc.addEventListener('pointercancel', onLift, options)
    open.current = {
      pointerId,
      target,
      downPoint: event.point,
      downTile: tile,
      hold: () => {
        held.current = release
      },
      detach,
    }
    setSceneCameraDrawing(camera, true)
    editor.setState({ stroke })
    invalidate()
  }, [resolved, tool, scene, raycaster, camera, editor, invalidate, closeStroke])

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
    const at = stroke.tool === 'fence' ? vertexAt : tileAt
    const to = at(resolved.origin, resolved.layout.lot, event.point.x, event.point.z)
    if (!to || (to[0] === stroke.to[0] && to[1] === stroke.to[1])) {
      return
    }
    editor.setState({ stroke: { ...stroke, to } })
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
    const regionUnder = (tile: readonly [number, number] | null): EditorSelection | null => {
      const id = tile && regionAt(resolved.regions, resolved.layout.lot, resolved.mask, tile[0], tile[1])?.id
      return id ? { type: 'region', id } : null
    }
    if (from[0] === to[0] && from[1] === to[1]) {
      if (stroke.tool === 'ground') {
        editor.setState({ selected: regionUnder(from) })
        return
      }
      const { origin, layout } = resolved
      const near = fenceCellNear(origin, layout.lot, active.downPoint.x, active.downPoint.z, layout.tile * LINE_TAP_SHARE)
      const line = near && fenceLineAt(resolved.fences, near.axis, near.line, near.cell)
      editor.setState({ selected: line ? { type: 'fence', id: line.id } : regionUnder(active.downTile) })
      return
    }
    if (stroke.tool === 'ground') {
      commitLayout(inputs, editor, applyStroke(inputs.getState().layout, rectBetween(from, to), brush))
      return
    }
    const range = lineRangeBetween(from, to)
    if (range) {
      commitLayout(inputs, editor, applyFenceStroke(inputs.getState().layout, range, fenceBrush))
    }
  }, [resolved, brush, fenceBrush, editor, inputs, closeStroke])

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
