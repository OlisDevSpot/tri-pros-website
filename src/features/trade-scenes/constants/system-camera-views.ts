import type { HomeSystemId } from '@/features/trade-scenes/types'
import type { CameraFraming } from '@/shared/components/scene/types'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { HOME_ANCHORS, READING_ANCHORS } from '@/features/trade-scenes/constants/home-anchors'
import { EQUIPMENT, HOME_FRAMINGS } from '@/features/trade-scenes/constants/home-geometry'
import { liftedFraming } from '@/features/trade-scenes/lib/lifted-framing'

// Every system is looked at from the home's own direction, nearer by the zoom, so a glide between two systems slides
// along the house instead of swinging around it. The zoom and the lens are working numbers, tuned by eye.
const SYSTEM_VIEW_ZOOM = 1.8
const SYSTEM_VIEW_FOV = 34
const [homeX, homeY, homeZ] = HOME_FRAMINGS.wide.position
const [aimX, aimY, aimZ] = HOME_FRAMINGS.wide.target
const SYSTEM_VIEW_OFFSET = [(homeX - aimX) / SYSTEM_VIEW_ZOOM, (homeY - aimY) / SYSTEM_VIEW_ZOOM, (homeZ - aimZ) / SYSTEM_VIEW_ZOOM] as const

function viewOf(target: readonly [number, number, number], lift: number): CameraFraming {
  const [x, y, z] = target
  const [dx, dy, dz] = SYSTEM_VIEW_OFFSET
  return liftedFraming({ position: [x + dx, y + dy, z + dz], target: [x, y, z], fov: SYSTEM_VIEW_FOV }, lift)
}

// Heating & cooling aims at the condenser's pad whatever the system is; a package or wall unit has no pad there yet.
export const SYSTEM_CAMERA_VIEWS: Record<HomeSystemId, (form: RoofForm, lift: number) => CameraFraming> = {
  'roof': (form, lift) => viewOf(HOME_ANCHORS[form].roof.position, lift),
  'attic': (form, lift) => viewOf(HOME_ANCHORS[form].attic.position, lift),
  'windows': (form, lift) => viewOf(READING_ANCHORS[form].window, lift),
  'walls': (form, lift) => viewOf(READING_ANCHORS[form]['exterior-wall'], lift),
  'heating-cooling': (_form, lift) => viewOf(EQUIPMENT.condenser.position, lift),
  'foundation': (form, lift) => viewOf(HOME_ANCHORS[form]['under-floor'].position, lift),
}
