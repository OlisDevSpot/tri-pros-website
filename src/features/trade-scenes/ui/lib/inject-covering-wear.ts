import type { Color, Texture, Vector3 } from 'three'

import { COVERING_WEAR_FRAGMENT, COVERING_WEAR_FRAGMENT_DECLARATIONS, COVERING_WEAR_VERTEX, COVERING_WEAR_VERTEX_DECLARATIONS } from '@/features/trade-scenes/constants/covering-wear-shader'

export interface CoveringWearUniforms {
  uDirt: { value: number }
  // Linear, as the shader's colour is.
  uDirtColor: { value: Color }
  uShape: { value: number }
  // The piece's length, exposed length and half width, in its own frame.
  uPiece: { value: Vector3 }
  uGrit: { value: Texture }
}

interface PatchableShader {
  vertexShader: string
  fragmentShader: string
  uniforms: Record<string, { value: unknown }>
}

// The uniforms are shared, not copied, so writing their values reaches the compiled program without a recompile. Runs after
// the textured patch on a textured course: <color_fragment> follows its map mix, so the dirt lies over the texture.
export function injectCoveringWear(shader: PatchableShader, uniforms: CoveringWearUniforms): void {
  Object.assign(shader.uniforms, uniforms)
  shader.vertexShader = COVERING_WEAR_VERTEX_DECLARATIONS + shader.vertexShader.replace('#include <begin_vertex>', COVERING_WEAR_VERTEX)
  shader.fragmentShader = COVERING_WEAR_FRAGMENT_DECLARATIONS + shader.fragmentShader.replace('#include <color_fragment>', COVERING_WEAR_FRAGMENT)
}
