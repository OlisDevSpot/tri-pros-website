import type { CameraFraming } from '@/shared/components/scene/types'

export interface CameraGoalState {
  framingKey: string
  recenters: number
  doubleTap: CameraFraming | null
}

export type CameraGoalEvent
  = { kind: 'render', framingKey: string, recenters: number }
    | { kind: 'double-tap', goal: CameraFraming }

// Compared by value: the framing prop is rebuilt on every render, so identity would drop a glide on each press.
export function cameraFramingKey(framing: CameraFraming): string {
  return `${framing.position.join(',')}|${framing.target.join(',')}|${framing.fov}`
}

// An equal render changes nothing because every press re-renders the rig and StrictMode re-runs effects.
export function cameraGoal(state: CameraGoalState, event: CameraGoalEvent): { state: CameraGoalState, resetMoved: boolean } {
  if (event.kind === 'double-tap') {
    return { state: { ...state, doubleTap: event.goal }, resetMoved: false }
  }
  if (event.framingKey === state.framingKey && event.recenters === state.recenters) {
    return { state, resetMoved: false }
  }
  return { state: { framingKey: event.framingKey, recenters: event.recenters, doubleTap: null }, resetMoved: true }
}
