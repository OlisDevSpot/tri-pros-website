import type { Object3D } from 'three'

export type SceneRenderer = 'webgl' | 'webgpu'

export interface CameraFraming {
  position: [number, number, number]
  target: [number, number, number]
  fov: number
}

export interface ScenePinRegistry {
  anchors: Map<string, Object3D>
  elements: Map<string, HTMLElement>
  readonly subscribe: (listener: () => void) => () => void
  readonly getIds: () => readonly string[]
  readonly register: (id: string, node: Object3D) => void
  readonly unregister: (id: string, node: Object3D) => void
}

export interface PieceLayout {
  x: number
  y: number
  z: number
  tilt: number
  width: number
  shade: number
}

export interface SceneBurst {
  running: boolean
  /** Live 0 to 1; read inside useFrame only. */
  progress: () => number
}
