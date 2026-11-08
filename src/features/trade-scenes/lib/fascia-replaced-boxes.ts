import type { BoxSpec, FasciaRotSpot, FasciaRun, TintedBoxes, Vec3 } from '@/features/trade-scenes/types'

import { ROOF_TRIM } from '@/features/trade-scenes/constants/home-details'
import { HOME_PALETTE } from '@/features/trade-scenes/constants/home-palette'
import { CUTAWAY_ROT } from '@/features/trade-scenes/constants/look-inside'
import { FASCIA_ROT } from '@/features/trade-scenes/constants/paint-wear'

type Span = readonly [number, number]

interface NewLength {
  face: FasciaRun['face']
  board: Span
  seam: Span
}

const { height: HEIGHT, thickness: THICKNESS } = ROOF_TRIM.fascia
const { lift: LIFT } = CUTAWAY_ROT
// A length and the rot it takes are worked out from the same joints by different sums, so their ends meet only within a
// rounding error.
const ROUNDING = 1e-9

// Each rotted end's new length on the run of its face: centred on the rot and cut where the run stops, with its seam showing
// past each end it keeps. A bottom strip has no length of its own; the lengths at its board's ends take it. A run that stops
// at a part's edge cuts its lengths there, so the parts of one fascia draw one length between them.
function newLengths(spots: readonly FasciaRotSpot[], runs: readonly FasciaRun[]): NewLength[] {
  return spots.flatMap((spot) => {
    const run = runs.find(candidate => candidate.face === spot.face)
    if (spot.bottom || run === undefined) {
      return []
    }
    const centre = (spot.along[0] + spot.along[1]) / 2
    const cut = (reach: number): Span => [Math.max(run.from, centre - reach), Math.min(run.to, centre + reach)]
    const board = cut(FASCIA_ROT.newLength / 2)
    return board[1] > board[0] ? [{ face: spot.face, board, seam: cut(FASCIA_ROT.newLength / 2 + FASCIA_ROT.seam) }] : []
  })
}

function boardBox([from, to]: Span, thickness: number, height: number): BoxSpec {
  return { size: [thickness, height, to - from], position: [0, 0, (from + to) / 2] }
}

// Where the build cut the fascia's rot out, a square new length standing over the old board's faces and edges, over a darker
// seam a little longer and a hair inside it, so it reads as a piece set in. In the gable fascia's own frame: centred on the
// board, its outer face toward −x, y up and the run along z, at that fascia's section; a fascia of another section stands the
// boxes on its own board.
export function fasciaReplacedBoxes(spots: readonly FasciaRotSpot[], runs: readonly FasciaRun[], color: string): [seams: TintedBoxes, boards: TintedBoxes] {
  const lengths = newLengths(spots, runs)
  return [
    { color: HOME_PALETTE.woodSeam, boxes: lengths.map(length => boardBox(length.seam, THICKNESS + LIFT, HEIGHT + LIFT)) },
    { color, boxes: lengths.map(length => boardBox(length.board, THICKNESS + LIFT * 2, HEIGHT + LIFT * 2)) },
  ]
}

// The group that stands the boxes on a fascia running along x with its outer face toward +z (the garage's, a flat roof's):
// turned from the gable fascia's frame and stretched to the board's own section.
export function fasciaBoardFrame({ size, position }: BoxSpec): { position: Vec3, rotation: Vec3, scale: Vec3 } {
  return { position: [0, position[1], position[2]], rotation: [0, Math.PI / 2, 0], scale: [size[2] / THICKNESS, size[1] / HEIGHT, 1] }
}

// The rot no new length takes: what still shows once the fascia is replaced.
export function fasciaRotLeft(spots: readonly FasciaRotSpot[], runs: readonly FasciaRun[]): FasciaRotSpot[] {
  const lengths = newLengths(spots, runs)
  return spots.filter(spot => !lengths.some(({ face, board }) => face === spot.face && board[0] <= spot.along[0] + ROUNDING && spot.along[1] <= board[1] + ROUNDING))
}
