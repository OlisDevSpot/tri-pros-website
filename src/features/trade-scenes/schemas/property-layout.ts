import type { LayoutSource, LotEdgeKind, LotGate, LotSide, Mass, MassRole, RoofShape, RoomStandIn } from '@/features/trade-scenes/types'
import { z } from 'zod'
import { foundationTypes } from '@/shared/modules/construction/core/constants/enums'

const roofShapes = ['gable', 'hip', 'flat'] as const satisfies readonly RoofShape[]
const massRoles = ['main', 'wing', 'garage'] as const satisfies readonly MassRole[]
const lotSides = ['left', 'right', 'back', 'front'] as const satisfies readonly LotSide[]
const lotEdgeKinds = ['blockWall', 'lowWall', 'woodFence', 'none'] as const satisfies readonly LotEdgeKind[]
const layoutSources = ['default', 'drafted', 'edited'] as const satisfies readonly LayoutSource[]
const roomKinds = ['living', 'kitchen', 'bed', 'bath'] as const satisfies readonly RoomStandIn['kind'][]
const gateSides = ['left', 'right'] as const satisfies readonly LotGate['side'][]
const gateKinds = ['woodFence', 'blockWall'] as const satisfies readonly LotGate['kind'][]
const ridgeAxes = ['x', 'z'] as const satisfies readonly NonNullable<Mass['ridgeAxis']>[]
const storyCounts = [1, 2] as const satisfies readonly Mass['stories'][]

// Far above any re-tiled lot; stops a crafted size from allocating gigabytes before the runs are checked.
export const LAYOUT_MAX_TILES_PER_SIDE = 512

// No real survey uses a tile outside this range; bounding it keeps zero, negative and absurd tiles out of the re-tile arithmetic.
export const LAYOUT_MIN_WIRE_TILE = 0.05
export const LAYOUT_MAX_WIRE_TILE = 10

// tsc fails here when a union gains a member the wire list lacks.
type Covers<Union, Listed> = [Union] extends [Listed] ? true : never
const _enumsCoverTheTypes: [
  Covers<RoofShape, typeof roofShapes[number]>,
  Covers<MassRole, typeof massRoles[number]>,
  Covers<LotSide, typeof lotSides[number]>,
  Covers<LotEdgeKind, typeof lotEdgeKinds[number]>,
  Covers<LayoutSource, typeof layoutSources[number]>,
  Covers<RoomStandIn['kind'], typeof roomKinds[number]>,
  Covers<LotGate['side'], typeof gateSides[number]>,
  Covers<LotGate['kind'], typeof gateKinds[number]>,
  Covers<NonNullable<Mass['ridgeAxis']>, typeof ridgeAxes[number]>,
  Covers<Mass['stories'], typeof storyCounts[number]>,
] = [true, true, true, true, true, true, true, true, true, true]
void _enumsCoverTheTypes

const index = z.number().int().nonnegative()
const count = z.number().int().positive()
const tileRect = z.object({ c0: index, r0: index, cols: count, rows: count })
const stories = z.union([z.literal(storyCounts[0]), z.literal(storyCounts[1])])

const massSchema = tileRect.extend({
  id: z.string().min(1),
  stories,
  ridgeAxis: z.enum(ridgeAxes).optional(),
  role: z.enum(massRoles),
})

const roomSchema = z.object({
  massId: z.string().min(1),
  kind: z.enum(roomKinds),
  span: tileRect,
  story: stories,
})

const edgeSchema = z.object({
  side: z.enum(lotSides),
  kind: z.enum(lotEdgeKinds),
  from: index,
  to: index,
})

const gateSchema = z.object({
  side: z.enum(gateSides),
  row: index,
  kind: z.enum(gateKinds),
})

interface WireLotSpans {
  c: number
  r: number
  edges: readonly { side: LotSide, from: number, to: number }[]
  gates: readonly { row: number }[]
}

function lotSpansFit({ c, r, edges, gates }: WireLotSpans): boolean {
  const length = (side: LotSide) => side === 'front' || side === 'back' ? c : r
  return edges.every((edge, i) => edge.from < edge.to
    && edge.to <= length(edge.side)
    && !edges.slice(i + 1).some(other => other.side === edge.side && edge.from < other.to && other.from < edge.to))
  && gates.every(gate => gate.row < r)
}

const fenceMapSchema = z.object({ across: z.string(), along: z.string() })

const draftSchema = z.object({
  address: z.string(),
  imageryDate: z.string().nullable(),
  sources: z.array(z.string()),
  confidence: z.number(),
})

export const propertyLayoutWireSchema = z.object({
  _v: z.literal(2),
  t: z.number().min(LAYOUT_MIN_WIRE_TILE).max(LAYOUT_MAX_WIRE_TILE),
  lot: z.object({
    c: count.max(LAYOUT_MAX_TILES_PER_SIDE),
    r: count.max(LAYOUT_MAX_TILES_PER_SIDE),
    existing: z.string(),
    proposed: z.string(),
    edges: z.array(edgeSchema),
    gates: z.array(gateSchema),
    fence: z.object({ existing: fenceMapSchema, proposed: fenceMapSchema }),
    grade: z.object({ padEndRow: index, walkDrop: z.number(), streetDrop: z.number() }),
  }).refine(lotSpansFit, { message: 'a lot edge or gate lies off its side or over another' }),
  house: z.object({
    masses: z.array(massSchema),
    roof: z.enum(roofShapes),
    foundation: z.enum(foundationTypes),
    rooms: z.array(roomSchema),
  }),
  source: z.enum(layoutSources),
  draft: draftSchema.optional(),
})

export type PropertyLayoutWire = z.infer<typeof propertyLayoutWireSchema>
