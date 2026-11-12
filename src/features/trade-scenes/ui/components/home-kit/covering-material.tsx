'use client'

import type { CanvasTexture, WebGLProgramParametersWithUniforms } from 'three'
import type { CoveringCourseKind } from '@/features/trade-scenes/types'
import type { CoveringWearUniforms } from '@/features/trade-scenes/ui/lib/inject-covering-wear'
import type { TexturedShaderExtension } from '@/features/trade-scenes/ui/lib/patch-textured-material'

import { useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useState } from 'react'
import { Color, DoubleSide, FrontSide, NoColorSpace, Vector3 } from 'three'

import { COVERING_DIRT } from '@/features/trade-scenes/constants/covering-wear'
import { COVERING_SHAPE, COVERING_WEAR_PROGRAM_KEY } from '@/features/trade-scenes/constants/covering-wear-shader'
import { SHAKE, SHINGLE, TILE } from '@/features/trade-scenes/lib/home-roof-layout'
import { TexturedMaterial } from '@/features/trade-scenes/ui/components/home-kit/textured-material'
import { injectCoveringWear } from '@/features/trade-scenes/ui/lib/inject-covering-wear'
import { createNoiseTexture } from '@/shared/components/scene/lib/create-noise-texture'

interface CoveringMaterialProps {
  shape: CoveringCourseKind
  // The covering's dirt share, 0 when it carries none.
  dirt: number
  roughness: number
  doubleSided: boolean
}

// Length, exposed length and half width, in the piece's own frame; a stretched piece's unit box is one metre across.
const PIECE_FRAME: Record<CoveringCourseKind, readonly [number, number, number]> = {
  shingle: [SHINGLE.length, SHINGLE.exposure, 0.5],
  shake: [SHAKE.length, SHAKE.exposure, 0.5],
  pan: [TILE.length, TILE.exposure, TILE.radius],
  cap: [TILE.length, TILE.exposure, TILE.radius],
}

// One grit for every covering, drawn on first use because the canvas only exists in the browser. Read as data, not colour:
// tagged sRGB, its #808080 would sample near 0.22 rather than 0.5 and darken every patch.
let grit: CanvasTexture | null = null
function coveringGrit(): CanvasTexture {
  if (!grit) {
    grit = createNoiseTexture('grit', '#808080', 11)
    grit.colorSpace = NoColorSpace
  }
  return grit
}

const coveringProgramCacheKey = () => COVERING_WEAR_PROGRAM_KEY

// Dirt, cracks and broken corners drawn in the covering's own material, so they add no draw call. Every course of a kind
// shares one program, so the course and the level reach it as uniforms and a level change never compiles a new one. The
// grit rides in a uniform, never as `map`: Thermal turns a see-through material with a map into a decal, and a ghosted
// covering is see-through.
export function CoveringMaterial({ shape, dirt, roughness, doubleSided }: CoveringMaterialProps) {
  const gl = useThree(state => state.gl)
  const invalidate = useThree(state => state.invalidate)
  // Made once and never replaced: the compiled program holds these objects.
  const [uniforms] = useState((): CoveringWearUniforms => ({ uDirt: { value: dirt }, uDirtColor: { value: new Color(COVERING_DIRT.color) }, uShape: { value: COVERING_SHAPE[shape] }, uPiece: { value: new Vector3(...PIECE_FRAME[shape]) }, uGrit: { value: coveringGrit() } }))
  const [extension] = useState((): TexturedShaderExtension => ({ patch: (shader: WebGLProgramParametersWithUniforms) => injectCoveringWear(shader, uniforms), key: COVERING_WEAR_PROGRAM_KEY }))

  useLayoutEffect(() => {
    uniforms.uDirt.value = dirt
    uniforms.uShape.value = COVERING_SHAPE[shape]
    uniforms.uPiece.value.set(...PIECE_FRAME[shape])
    invalidate()
  }, [uniforms, dirt, shape, invalidate])

  // The load uploads what a material holds, not what its onBeforeCompile hands the program.
  useEffect(() => {
    gl.initTexture(uniforms.uGrit.value)
  }, [gl, uniforms])

  if (shape === 'shingle') {
    return <TexturedMaterial set="shingle" map="grey" color="#ffffff" roughness={roughness} extend={extension} />
  }
  return (
    <meshStandardMaterial
      roughness={roughness}
      side={doubleSided ? DoubleSide : FrontSide}
      onBeforeCompile={extension.patch}
      customProgramCacheKey={coveringProgramCacheKey}
    />
  )
}
