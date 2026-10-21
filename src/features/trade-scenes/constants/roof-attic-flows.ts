import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { HomePaintKey } from '@/features/trade-scenes/constants/home-thermal-zones'
import type { Weather } from '@/shared/modules/construction/core/types'

import { KIT_PIN_Z } from '@/features/trade-scenes/constants/roof-attic-kit'

type Vec2 = readonly [number, number]

// Look numbers for the flows drawn through the roof-attic kit, in the kit's metres; tuned at the owner's look pick.
export const KIT_FLOW = {
  // A full flow (share 1) draws this wide; a share is drawn to scale, so the narrowing is the story.
  width: 0.4,
  // A share above zero never draws thinner than this, so a small flow still reads as a thread from across the table.
  minWidth: 0.035,
  // The flows run just in front of the section's cut end, where every part shows its edge, so no part ever hides them.
  z: KIT_PIN_Z - 0.24,
  // How far up the front slope the line crosses the gable's parts.
  pitchedAlong: 1.15,
  // Where the line crosses a flat roof, clear of the part pins.
  lowSlopeX: -0.9,
  // From the covering to where the sun or the rain comes from, and where winter heat escapes to.
  sky: { 'pitched': [0, 1.1], 'low-slope': [-0.3, 1] } as const satisfies Record<HomeRoofForm, Vec2>,
  // The sun the covering turns back, bounced off its slope.
  reflected: { 'pitched': [-0.6, 0.45], 'low-slope': [0.3, 0.75] } as const satisfies Record<HomeRoofForm, Vec2>,
  // The winter warmth the radiant barrier turns back, arcing down toward the rooms.
  barrierArc: [[0.22, -0.08], [0.42, -0.26], [0.55, -0.42]] as const satisfies readonly Vec2[],
  // Below the ceiling, into the room under it.
  room: 0.42,
  // Water rides this high over the surface it sheds along.
  sheetOver: 0.025,
  // Water leaves the drip edge just out from its plumb leg.
  offEdge: [-0.03, -0.06] as const satisfies Vec2,
  // Where no gutter catches it, water off the eave falls this far past the wall.
  spill: [-0.08, -0.9] as const satisfies Vec2,
  // Water lands in the gutter's trough a little way in from the cut end, so it reads as caught.
  gutterZ: KIT_PIN_Z + 0.25,
  // A part thinner than this along the line gets one station at its middle instead of one per face.
  faceStationMin: 0.02,
  // Below this the flow has stopped.
  stopped: 1e-3,
  // How hard each flow burns; the bounced flows sit back so the main flow leads.
  // Kept low enough that the core keeps its hue under the additive glow instead of burning white.
  intensity: { main: 1.3, reflected: 1.1 },
  // Scroll speed while a burst runs.
  speed: 0.6,
} as const

// How far each covering stands off its underlayment, where a flow meets its outer face.
export const KIT_COVERING_RISE: Readonly<Record<string, number>> = {
  'default': 0.03,
  'tile': 0.13,
  'wood-shake': 0.04,
}

export const KIT_FLOW_COLORS = {
  // A softer warm than summer's: the mild afternoon's heat is gentle.
  normal: '#f6a25e',
  summer: '#ff7a2f',
  // Still heat, but a cooler warm than summer's, so the season reads at once.
  winter: '#ffb45c',
  rain: '#4fb3ff',
} as const satisfies Record<Weather, string>

// A worn part the rain walk soaked: a dark rot patch where the water crosses it, sized by the share it soaked. A part up to
// `throughMax` thick is stained right through, so the rot shows from the attic as well as from above.
export const KIT_ROT = { radius: 0.55, color: '#2c2118', lift: 0.004, throughMax: 0.05, segments: 28, z: KIT_PIN_Z + 0.24 } as const

// The drip under a ceiling the rain gets past, in the home's drip look, falling into the room below the kit's ceiling; drawn
// larger than the home's so a drop still reads from the zoom's distance, and hung under the ceiling itself, just in from the
// cut end, beside the flow's end rather than inside it.
export const KIT_DRIP = { fall: 0.5, scale: 1.8, z: KIT_PIN_Z + 0.12 } as const

// Where the section's three readings are pinned, on the end facing the camera and clear of the part pins. The roof's reading
// rides the covering and the ceiling's the ceiling as they peel; the attic's stays in the air between them.
export const KIT_READING_SPOTS = {
  'pitched': {
    roof: { rider: 'covering', slopeAlong: 1.85, over: 0.06 },
    attic: { rider: null, point: [0.75, 0.45, KIT_PIN_Z] },
    ceiling: { rider: 'ceiling', point: [-1.3, -0.1, KIT_PIN_Z] },
  },
  'low-slope': {
    roof: { rider: 'covering', point: [0.9, 0.33, KIT_PIN_Z] },
    attic: { rider: null, point: [1.5, 0.12, KIT_PIN_Z] },
    ceiling: { rider: 'ceiling', point: [-1.3, -0.1, KIT_PIN_Z] },
  },
} as const

// Which of the home's paint zones a kit part reads as when there is no heat walk to paint it from (a storm), matching the
// groups the home tags, so the zoomed parts and the house wear one colour. Any part not listed is the roof's.
export const KIT_PART_PAINT_ZONES: Readonly<Record<string, HomePaintKey>> = {
  'ceiling': 'ceiling',
  'air-sealing': 'ceiling',
  'attic-insulation': 'attic',
  'rafters': 'attic',
  'radiant-barrier': 'attic',
}

// The kit's wall stubs and parapet are the house's outside walls.
export const KIT_FRAME_PAINT_ZONE: HomePaintKey = 'exterior'
