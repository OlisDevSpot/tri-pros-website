import { CatmullRomCurve3, TubeGeometry, Vector3 } from 'three'

import { sampleProfile } from '@/shared/components/scene/lib/sample-profile'

const BASE_RADIUS = 1
const RADIAL_SEGMENTS = 12

// A unit tube whose rings are then scaled to the width profile, so one geometry draws the flow narrowing
// through each part instead of stacking separate tubes.
export function buildTaperedTube(points: readonly [number, number, number][], widths: readonly number[], segments = 48): TubeGeometry {
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)))
  const tube = new TubeGeometry(curve, segments, BASE_RADIUS, RADIAL_SEGMENTS, false)
  const position = tube.getAttribute('position')
  const center = new Vector3()
  const vertex = new Vector3()
  for (let ring = 0; ring <= segments; ring++) {
    const t = ring / segments
    curve.getPointAt(t, center)
    const scale = sampleProfile(widths, t) / 2 / BASE_RADIUS
    for (let side = 0; side <= RADIAL_SEGMENTS; side++) {
      const index = ring * (RADIAL_SEGMENTS + 1) + side
      vertex.fromBufferAttribute(position, index).sub(center).multiplyScalar(scale).add(center)
      position.setXYZ(index, vertex.x, vertex.y, vertex.z)
    }
  }
  position.needsUpdate = true
  tube.computeVertexNormals()
  return tube
}
