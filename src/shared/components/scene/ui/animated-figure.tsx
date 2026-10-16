'use client'

import type { AnimationAction, Material } from 'three'

import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { AnimationClip, AnimationMixer, Mesh, MeshBasicMaterial } from 'three'

import { FIGURE } from '@/shared/components/scene/constants/figure'
import { useGltfAsset } from '@/shared/components/scene/hooks/use-gltf-asset'
import { collectMaterials } from '@/shared/components/scene/lib/collect-materials'

interface AnimatedFigureProps {
  url: string
  clip: string
  palette: Record<string, string>
  running: boolean
  thermal?: { color: string }
}

type Tintable = Material & { color: { set: (value: string) => void } }

export function AnimatedFigure({ url, clip, palette, running, thermal }: AnimatedFigureProps) {
  const gltf = useGltfAsset(url)
  const invalidate = useThree(state => state.invalidate)
  const mixer = useMemo(() => new AnimationMixer(gltf.scene), [gltf.scene])
  const current = useRef<AnimationAction | null>(null)
  const runningRef = useRef(running)
  runningRef.current = running

  useEffect(() => () => {
    mixer.stopAllAction()
    mixer.uncacheRoot(gltf.scene)
    current.current = null
  }, [mixer, gltf.scene])

  // The materials are this figure's own clones (see useGltfAsset), so recolouring never leaks to another figure.
  const paletteKey = JSON.stringify(palette)
  useEffect(() => {
    const colours = JSON.parse(paletteKey) as Record<string, string>
    for (const material of collectMaterials(gltf.scene)) {
      const colour = colours[material.name]
      if (colour && 'color' in material) {
        (material as Tintable).color.set(colour)
      }
    }
    invalidate()
  }, [gltf.scene, paletteKey, invalidate])

  const thermalColor = thermal?.color
  useEffect(() => {
    if (!thermalColor) {
      return
    }
    const flat = new MeshBasicMaterial({ color: thermalColor, toneMapped: false })
    const originals = new Map<Mesh, Mesh['material']>()
    gltf.scene.traverse((object) => {
      if (object instanceof Mesh) {
        originals.set(object, object.material)
        object.material = flat
      }
    })
    invalidate()
    return () => {
      originals.forEach((material, mesh) => {
        mesh.material = material
      })
      flat.dispose()
      invalidate()
    }
  }, [gltf.scene, thermalColor, invalidate])

  useEffect(() => {
    const found = AnimationClip.findByName(gltf.animations, clip)
    if (!found) {
      return
    }
    const next = mixer.clipAction(found)
    const previous = current.current
    next.reset().play()
    if (previous && previous !== next && runningRef.current) {
      next.crossFadeFrom(previous, FIGURE.crossfadeSeconds, false)
    }
    else if (previous && previous !== next) {
      previous.stop()
    }
    current.current = next
    if (!runningRef.current) {
      mixer.update(0)
    }
    invalidate()
  }, [gltf.animations, clip, mixer, invalidate])

  // Stopped means the rest frame of the clip it is on: a mid-stride pose left frozen reads as a glitch.
  useEffect(() => {
    if (running) {
      invalidate()
      return
    }
    const action = current.current
    if (!action) {
      return
    }
    mixer.stopAllAction()
    action.reset().play()
    action.time = 0
    mixer.update(0)
    invalidate()
  }, [running, mixer, invalidate])

  useFrame((state, delta) => {
    if (!running) {
      return
    }
    mixer.update(Math.min(delta, FIGURE.maxFrameSeconds))
    state.invalidate()
  })

  return <primitive object={gltf.scene} />
}
