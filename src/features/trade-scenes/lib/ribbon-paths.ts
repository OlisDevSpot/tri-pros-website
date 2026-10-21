import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'
import type { FlowProfile, ResolvedPart, Season, WaterFlow } from '@/shared/modules/construction/core/types'

import { KIT_COVERING_RISE, KIT_DRIP, KIT_FLOW, KIT_ROT } from '@/features/trade-scenes/constants/roof-attic-flows'
import {
  KIT_GUTTER,
  KIT_INSULATION_DEPTH,
  KIT_PEEL,
  LOW_SLOPE_COVERING_BASE,
  LOW_SLOPE_KIT,
  PITCHED_COVERING_BASE,
  PITCHED_KIT,
} from '@/features/trade-scenes/constants/roof-attic-kit'
import { frontSlopePoint, gutterCentre } from '@/features/trade-scenes/lib/roof-attic-kit-points'

export type RibbonPoint = [number, number, number]

/** A flow's line through the kit and its share (0..1) at each point. */
export interface RibbonPath {
  points: RibbonPoint[]
  widths: number[]
}

// Where the line crosses one part: its face toward the rooms and its face toward the sky, in the kit at this peel.
interface LineSpan {
  partId: string
  inner: RibbonPoint
  outer: RibbonPoint
}

// The parts the flow line crosses, inside → out. Every part that changes a flow sits on it; the fittings at the edges and the
// framing the line passes between change nothing, so the line can skip them without the widths jumping.
const LINE_PARTS = ['ceiling', 'attic-insulation', 'radiant-barrier', 'deck', 'underlayment', 'covering'] as const

// A point on a part, carried where the peel has lifted that part.
function lift(form: HomeRoofForm, partId: string, peel: number, point: readonly [number, number, number]): RibbonPoint {
  const [dx, dy, dz] = KIT_PEEL[form][partId] ?? [0, 0, 0]
  return [point[0] + dx * peel, point[1] + dy * peel, point[2] + dz * peel]
}

const offsetBy = (point: readonly [number, number, number], by: readonly [number, number]): RibbonPoint => [point[0] + by[0], point[1] + by[1], point[2]]

function insulationDepth(form: HomeRoofForm, material: string | null): number {
  const laid = KIT_INSULATION_DEPTH[material ?? ''] ?? 0
  return form === 'low-slope' ? Math.min(laid, LOW_SLOPE_KIT.joistDepth - 0.01) : laid
}

function coveringRise(form: HomeRoofForm, material: string | null): number {
  return form === 'low-slope' ? LOW_SLOPE_KIT.capSheet : KIT_COVERING_RISE[material ?? ''] ?? KIT_COVERING_RISE.default
}

// [inner, outer] heights of each line part off the rafters' top (gable, across the slope) or the ceiling's top (flat roof).
function faceHeights(form: HomeRoofForm, part: ResolvedPart): readonly [number, number] | null {
  const pitched = form === 'pitched'
  const kit = pitched ? PITCHED_KIT : LOW_SLOPE_KIT
  const base = pitched ? 0 : LOW_SLOPE_KIT.joistDepth
  switch (part.id) {
    case 'ceiling': return [-kit.drywall, 0]
    case 'attic-insulation': return [0, insulationDepth(form, part.material)]
    case 'radiant-barrier': return pitched ? [-PITCHED_KIT.rafterDepth - kit.foil, -PITCHED_KIT.rafterDepth] : [base - kit.foil, base]
    case 'deck': return [base, base + kit.deck]
    case 'underlayment': return [base + kit.deck + kit.membrane, base + kit.deck + kit.membrane * 2]
    case 'covering': {
      const under = pitched ? PITCHED_COVERING_BASE : LOW_SLOPE_COVERING_BASE
      return [under, under + coveringRise(form, part.material)]
    }
    default: return null
  }
}

const SLOPED = new Set(['radiant-barrier', 'deck', 'underlayment', 'covering'])

// Where the line crosses each drawn part at this peel. On a gable it runs across the front slope's parts, then straight down
// through the attic below where it left them; on a flat roof it is one plumb line.
function lineSpans(form: HomeRoofForm, parts: readonly ResolvedPart[], peel: number): LineSpan[] {
  const z = KIT_FLOW.z
  const [atticX] = frontSlopePoint(KIT_FLOW.pitchedAlong, -PITCHED_KIT.rafterDepth)
  const spans: LineSpan[] = []
  for (const id of LINE_PARTS) {
    const part = parts.find(candidate => candidate.id === id && candidate.material !== null)
    const heights = part && faceHeights(form, part)
    if (!part || !heights) {
      continue
    }
    const at = (height: number): RibbonPoint => {
      if (form === 'low-slope') {
        return [KIT_FLOW.lowSlopeX, height, z]
      }
      return SLOPED.has(id) ? frontSlopePoint(KIT_FLOW.pitchedAlong, height, z) : [atticX, height, z]
    }
    spans.push({ partId: id, inner: lift(form, id, peel, at(heights[0])), outer: lift(form, id, peel, at(heights[1])) })
  }
  return spans
}

const distance = (a: RibbonPoint, b: RibbonPoint) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const midpoint = (a: RibbonPoint, b: RibbonPoint): RibbonPoint => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]

// A curve through two points at one spot has no direction there, so a point on top of the last one only updates its share.
function push(path: RibbonPath, point: RibbonPoint, width: number): void {
  const last = path.points.at(-1)
  if (last && distance(last, point) < 1e-3) {
    path.widths[path.widths.length - 1] = width
    return
  }
  path.points.push(point)
  path.widths.push(width)
}

// A part crossed by the flow: its entry face at the share arriving, its exit face at the share leaving; a part too thin to
// show both is one station at its middle with the share leaving.
function crossSpan(path: RibbonPath, entry: RibbonPoint, exit: RibbonPoint, entryWidth: number, exitWidth: number): void {
  if (distance(entry, exit) < KIT_FLOW.faceStationMin) {
    push(path, midpoint(entry, exit), exitWidth)
    return
  }
  push(path, entry, entryWidth)
  push(path, exit, exitWidth)
}

export interface HeatRibbonPaths {
  main: RibbonPath
  /** Summer: what the covering sends back to the sky. Winter: what the radiant barrier turns back down to the rooms. */
  reflected: RibbonPath | null
}

// The heat ribbon's widths are the walk's boundaries, read across each part it crosses. Summer pours down from the sky; winter
// rises from the room and escapes.
export function heatRibbonPaths(form: HomeRoofForm, parts: readonly ResolvedPart[], heat: FlowProfile, season: Season, peel: number): HeatRibbonPaths | null {
  const spans = lineSpans(form, parts, peel)
  const first = spans[0]
  const last = spans.at(-1)
  if (!first || !last) {
    return null
  }
  // The boundaries count from the source side: outside for summer, inside for winter.
  const fromSource = season === 'summer' ? [...parts].reverse() : parts
  const boundaryIndex = (partId: string) => fromSource.findIndex(part => part.id === partId)
  const flowOrder = season === 'summer' ? [...spans].reverse() : spans
  const sky = offsetBy(last.outer, KIT_FLOW.sky[form])
  const room: RibbonPoint = [first.inner[0], first.inner[1] - KIT_FLOW.room, first.inner[2]]

  const main: RibbonPath = { points: [], widths: [] }
  // What reaches the surface is what the walk carries on in plus what the surface sends back, so a mild day arrives thin rather than
  // full width and collapsing at the roof.
  push(main, season === 'summer' ? sky : room, (heat.boundaries[0] ?? 0) + heat.reflected)
  for (const span of flowOrder) {
    const index = boundaryIndex(span.partId)
    const entry = season === 'summer' ? span.outer : span.inner
    const exit = season === 'summer' ? span.inner : span.outer
    crossSpan(main, entry, exit, heat.boundaries[index], heat.boundaries[index + 1])
  }
  push(main, season === 'summer' ? room : sky, heat.boundaries.at(-1) ?? 0)

  return { main, reflected: season === 'summer' ? summerBounce(form, last, heat.reflected) : barrierArc(spans, heat, boundaryIndex) }
}

function summerBounce(form: HomeRoofForm, surface: LineSpan, reflected: number): RibbonPath | null {
  if (reflected <= KIT_FLOW.stopped) {
    return null
  }
  const [dx, dy] = KIT_FLOW.reflected[form]
  return {
    points: [surface.outer, offsetBy(surface.outer, [dx * 0.5, dy * 0.5]), offsetBy(surface.outer, [dx, dy])],
    widths: [reflected, reflected, reflected * 0.6],
  }
}

// The barrier turns back the share it drops: the walk's boundary before it less the boundary after it.
function barrierArc(spans: readonly LineSpan[], heat: FlowProfile, boundaryIndex: (partId: string) => number): RibbonPath | null {
  const barrier = spans.find(span => span.partId === 'radiant-barrier')
  if (!barrier) {
    return null
  }
  const index = boundaryIndex(barrier.partId)
  const turnedBack = heat.boundaries[index] - heat.boundaries[index + 1]
  if (turnedBack <= KIT_FLOW.stopped) {
    return null
  }
  const points = [barrier.inner, ...KIT_FLOW.barrierArc.map(step => offsetBy(barrier.inner, step))]
  return { points, widths: points.map((_, at) => at === points.length - 1 ? turnedBack * 0.6 : turnedBack) }
}

export interface RainRibbonPath {
  path: RibbonPath
  /** Where a drop forms under the ceiling, when the rain gets past it. */
  drip: RibbonPoint | null
}

const SHEDS = new Set(['surface', 'shed-water'])

// The rain walks down from the sky through each part, thinning where a worn part soaks it up. A sound shedding part stops it:
// from there it runs down that part's surface to the eave, over the drip edge and into the gutter (or off the roof without one).
export function rainRibbonPath(form: HomeRoofForm, parts: readonly ResolvedPart[], water: WaterFlow, peel: number): RainRibbonPath | null {
  const spans = lineSpans(form, parts, peel)
  const top = spans.at(-1)
  if (!top) {
    return null
  }
  const path: RibbonPath = { points: [], widths: [] }
  push(path, offsetBy(top.outer, KIT_FLOW.sky[form]), water.boundaries[0] ?? 1)

  for (const span of [...spans].reverse()) {
    const part = parts.find(candidate => candidate.id === span.partId)
    const level = water.parts[span.partId]
    if (!part || !level) {
      continue
    }
    if (SHEDS.has(part.role) && !part.edge && level.outer > KIT_FLOW.stopped && level.inner <= KIT_FLOW.stopped) {
      push(path, offsetBy(span.outer, sheetNormal(form, KIT_FLOW.sheetOver)), level.outer)
      shedRun(path, form, parts, part, water.shed, peel)
      return { path, drip: null }
    }
    crossSpan(path, span.outer, span.inner, level.outer, level.inner)
    if (level.inner <= KIT_FLOW.stopped) {
      return { path, drip: null }
    }
  }

  const ceiling = spans[0]
  const under: RibbonPoint = [ceiling.inner[0], ceiling.inner[1] - 0.03, ceiling.inner[2]]
  push(path, under, water.reachesInside)
  return { path, drip: water.reachesInside > KIT_FLOW.stopped ? [ceiling.inner[0], ceiling.inner[1], KIT_DRIP.z] : null }
}

function sheetNormal(form: HomeRoofForm, over: number): readonly [number, number] {
  if (form === 'low-slope') {
    return [0, over]
  }
  return [-over * Math.sin(PITCHED_KIT.pitch), over * Math.cos(PITCHED_KIT.pitch)]
}

// Down the shedding part's surface to the eave, then over the drip edge (when there is one) and into the gutter, landing in
// its trough a little way in from the cut end so it reads as caught.
function shedRun(path: RibbonPath, form: HomeRoofForm, parts: readonly ResolvedPart[], shedding: ResolvedPart, shed: number, peel: number): void {
  const has = (id: string) => parts.some(part => part.id === id && part.material !== null)
  const sheet = sheetNormal(form, KIT_FLOW.sheetOver)
  const height = faceHeights(form, shedding)?.[1] ?? 0
  const onSurface = (point: RibbonPoint) => offsetBy(lift(form, shedding.id, peel, point), sheet)
  const z = KIT_FLOW.z

  if (form === 'pitched') {
    const eaveAlong = -PITCHED_KIT.overhang + 0.02
    push(path, onSurface(frontSlopePoint((KIT_FLOW.pitchedAlong + eaveAlong) / 2, height, z)), shed)
    push(path, onSurface(frontSlopePoint(eaveAlong, height, z)), shed)
  }
  else {
    const front = -LOW_SLOPE_KIT.halfSpan - LOW_SLOPE_KIT.overhang + 0.02
    push(path, onSurface([(KIT_FLOW.lowSlopeX + front) / 2, height, z]), shed)
    push(path, onSurface([front, height, z]), shed)
  }

  if (has('drip-edge')) {
    const edge: RibbonPoint = form === 'pitched'
      ? frontSlopePoint(-PITCHED_KIT.overhang, PITCHED_COVERING_BASE, z)
      : [-LOW_SLOPE_KIT.halfSpan - LOW_SLOPE_KIT.overhang - LOW_SLOPE_KIT.fascia, LOW_SLOPE_COVERING_BASE, z]
    push(path, offsetBy(lift(form, 'drip-edge', peel, edge), KIT_FLOW.offEdge), shed)
  }

  if (has('gutter')) {
    const [gx, gy] = gutterCentre(form)
    push(path, lift(form, 'gutter', peel, [gx, gy - KIT_GUTTER.height * 0.15, KIT_FLOW.gutterZ]), shed)
    return
  }
  const last = path.points.at(-1)
  if (last) {
    push(path, offsetBy(last, KIT_FLOW.spill), shed)
  }
}

export interface RotSpot {
  position: RibbonPoint
  /** Turn about the kit's z: the slope's pitch for a part laid on the gable, 0 for a level one. */
  tilt: number
  /** Through a thin part, so the rot shows from the attic too; on a thick one, only its top. */
  thickness: number
}

// Where the rain crosses a soaked part, at the part's resting place (the patch rides with the part as it peels), set back from
// the cut end onto the part itself.
export function rotPatchSpot(form: HomeRoofForm, part: ResolvedPart): RotSpot | null {
  const heights = faceHeights(form, part)
  if (!heights) {
    return null
  }
  const [inner, outer] = heights
  const through = outer - inner <= KIT_ROT.throughMax
  const height = through ? (inner + outer) / 2 : outer
  const thickness = through ? outer - inner + KIT_ROT.lift * 2 : KIT_ROT.lift * 2
  if (form === 'low-slope') {
    return { position: [KIT_FLOW.lowSlopeX, height, KIT_ROT.z], tilt: 0, thickness }
  }
  if (SLOPED.has(part.id)) {
    return { position: frontSlopePoint(KIT_FLOW.pitchedAlong, height, KIT_ROT.z), tilt: PITCHED_KIT.pitch, thickness }
  }
  const [atticX] = frontSlopePoint(KIT_FLOW.pitchedAlong, -PITCHED_KIT.rafterDepth)
  return { position: [atticX, height, KIT_ROT.z], tilt: 0, thickness }
}

// The ribbon draws its rings evenly along the curve's length, so each share is placed by how far along the line it sits. A share
// above zero never draws thinner than a readable thread.
export function ribbonWidths(path: RibbonPath, samples: number): number[] {
  const lengths = [0]
  for (let index = 1; index < path.points.length; index++) {
    lengths.push(lengths[index - 1] + distance(path.points[index - 1], path.points[index]))
  }
  const total = lengths.at(-1) ?? 0
  const metres = (share: number) => share > KIT_FLOW.stopped ? Math.max(share * KIT_FLOW.width, KIT_FLOW.minWidth) : 0
  return Array.from({ length: samples }, (_, sample) => {
    const at = samples > 1 ? total * sample / (samples - 1) : 0
    const found = lengths.findIndex(length => length >= at)
    // Rounding can leave the last sample a hair past the end.
    const index = found < 0 ? lengths.length - 1 : Math.max(1, found)
    const from = lengths[index - 1]
    const span = lengths[index] - from
    const t = span > 0 ? (at - from) / span : 0
    const share = path.widths[index - 1] + (path.widths[index] - path.widths[index - 1]) * Math.min(Math.max(t, 0), 1)
    return metres(Number.isFinite(share) ? share : 0)
  })
}
