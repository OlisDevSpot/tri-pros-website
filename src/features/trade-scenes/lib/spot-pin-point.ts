import type { OutdoorUnitId } from '@/features/trade-scenes/lib/outdoor-unit-of'
import type { HomeSpotId, HomeSystemId, Vec3 } from '@/features/trade-scenes/types'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { HOME_ANCHORS, READING_ANCHORS } from '@/features/trade-scenes/constants/home-anchors'
import { PACKAGE_UNIT } from '@/features/trade-scenes/constants/home-equipment-sizes'
import { EQUIPMENT, MINI_SPLIT_OUTDOOR } from '@/features/trade-scenes/constants/home-geometry'
import { systemPartFocus } from '@/features/trade-scenes/lib/system-part-focus'

// Over the unit's top, clear of its fan: the condenser's from the point its parts' pins take, the package unit's from its
// base on the curb, the mini-split outdoor unit's from its middle. Working numbers, set by eye.
const OVER_THE_UNIT: Record<OutdoorUnitId, number> = {
  'condenser': 0.75,
  'package-unit': PACKAGE_UNIT.size[1] + 0.35,
  'mini-split-outdoor': MINI_SPLIT_OUTDOOR.size[1] / 2 + 0.35,
}
// At the roof, over the plenum box where the air leaves into the attic, clear of its top. A working number, set by eye.
const OVER_THE_PLENUM = EQUIPMENT.plenum.size[1] / 2 + 0.35
// The wall's pin stands this far over the exterior-wall reading's own dot, so Thermal's dot and the pin never share a point.
// A working number.
const OVER_THE_WALL_READING = 0.55
// A spot's pins show only outside Look inside, where nothing is peeled, nothing steps and no run is opened.
const AT_REST = [0, [], []] as const

// Where a system's pin stands when its spot is tapped, before the foundation lifts it: where its camera view looks, so the
// pin and the pick that follows it land on the same thing. Only the systems a spot opens have one. At the roof, heating &
// cooling's stands where every home the roof offers it on sends its air into the attic: an attic unit's plenum, or the trunk
// a closet or a package unit brings there. At the equipment spot it stands over `outdoor`, the unit the side on show draws;
// a side that draws nothing outside (Today, before a build's unit) keeps the condenser's place.
export function spotPinPoint(system: HomeSystemId, form: RoofForm, outdoor: OutdoorUnitId | null, spot: HomeSpotId = 'equipment'): Vec3 {
  switch (system) {
    case 'roof':
    case 'attic':
      return HOME_ANCHORS[form][system].position
    case 'windows':
      return systemPartFocus(system, form, 'glazing', ...AT_REST)!
    case 'heating-cooling': {
      if (spot === 'roof') {
        const [x, y, z] = EQUIPMENT.plenum.position
        return [x, y + OVER_THE_PLENUM, z]
      }
      const unit = outdoor ?? 'condenser'
      const [x, y, z] = systemPartFocus(system, form, unit, ...AT_REST)!
      return [x, y + OVER_THE_UNIT[unit], z]
    }
    case 'walls': {
      const [x, y, z] = READING_ANCHORS[form]['exterior-wall']
      return [x, y + OVER_THE_WALL_READING, z]
    }
    case 'foundation':
      throw new Error(`no spot opens ${system}`)
  }
}
