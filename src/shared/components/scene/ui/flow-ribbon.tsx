'use client'

import type { RibbonStyle } from '@/shared/components/scene/constants/ribbon-styles'

import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo } from 'react'
import { AdditiveBlending, Color } from 'three'

import { RIBBON_FRAGMENT_SHADER, RIBBON_VERTEX_SHADER } from '@/shared/components/scene/constants/ribbon-shader'
import { RIBBON_STYLE_UNIFORMS } from '@/shared/components/scene/constants/ribbon-styles'
import { useSceneMotion } from '@/shared/components/scene/contexts/scene-motion-context'
import { useEased } from '@/shared/components/scene/hooks/use-eased'
import { useOwnedGeometry } from '@/shared/components/scene/hooks/use-owned-geometry'
import { buildTaperedTube } from '@/shared/components/scene/lib/build-tapered-tube'

interface FlowRibbonProps {
  points: readonly [number, number, number][]
  widths: readonly number[]
  color: string
  intensity?: number
  style?: RibbonStyle
  speed?: number
}

export function FlowRibbon({ points, widths, color, intensity = 2.2, style = 'stream', speed = 0.6 }: FlowRibbonProps) {
  const { reducedMotion } = useSceneMotion()
  const uniforms = useMemo(() => ({
    uColor: { value: new Color(color) },
    uIntensity: { value: intensity },
    uTime: { value: 0 },
    uStripes: { value: RIBBON_STYLE_UNIFORMS[style].stripes },
    uSharpness: { value: RIBBON_STYLE_UNIFORMS[style].sharpness },
    uAmplitude: { value: RIBBON_STYLE_UNIFORMS[style].amplitude },
  // Built once; colour, intensity and style ease or update through the uniforms below.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [])

  // Width changes rebuild the tube; the narrowing reads as motion because the old and new widths are eased.
  const widthKey = widths.join(',')
  const geometry = useOwnedGeometry(() => buildTaperedTube(points, widths), [points, widthKey])

  const target = new Color(color)
  useEased([target.r, target.g, target.b, intensity] as const, ([r, g, b, nextIntensity]) => {
    uniforms.uColor.value.setRGB(r, g, b)
    uniforms.uIntensity.value = nextIntensity
  })
  const invalidate = useThree(state => state.invalidate)
  useLayoutEffect(() => {
    uniforms.uStripes.value = RIBBON_STYLE_UNIFORMS[style].stripes
    uniforms.uSharpness.value = RIBBON_STYLE_UNIFORMS[style].sharpness
    uniforms.uAmplitude.value = RIBBON_STYLE_UNIFORMS[style].amplitude
    invalidate()
  }, [uniforms, style, invalidate])

  // A scrolling ribbon keeps asking for frames while it is on screen; with reduced motion it holds still
  // and shows the flow by width alone.
  useFrame((state, delta) => {
    if (reducedMotion) {
      return
    }
    uniforms.uTime.value += delta * speed
    state.invalidate()
  })

  return (
    <mesh geometry={geometry}>
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={RIBBON_VERTEX_SHADER}
        fragmentShader={RIBBON_FRAGMENT_SHADER}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </mesh>
  )
}
