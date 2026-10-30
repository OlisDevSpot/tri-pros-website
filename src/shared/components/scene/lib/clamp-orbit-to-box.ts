import type { Box3, Vector3 } from 'three'

// Moving the camera by the target's delta keeps the orbit's angle and distance while the target stays in the box.
export function clampOrbitToBox(target: Vector3, position: Vector3, box: Box3): boolean {
  const before = target.clone()
  box.clampPoint(target, target)
  if (target.equals(before)) {
    return false
  }
  position.add(target.clone().sub(before))
  return true
}
