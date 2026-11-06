import type { BoxSpec, HouseWall, WallOpening } from '@/features/trade-scenes/types'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'

// How far a mark reaches from its middle along the wall's run (`along` is that axis) and up it. A crack or a flake is turned,
// so it may reach as far as its diagonal either way.
export function markReach(box: BoxSpec, along: 0 | 2): readonly [number, number] {
  const diagonal = Math.hypot(box.size[1], box.size[along]) / 2
  return box.rotation ? [diagonal, diagonal] : [box.size[along] / 2, box.size[1] / 2]
}

const alongOf = (wall: HouseWall) => wall.run === 'z' ? 2 : 0

// The marks on the walls split by an opening held through one of them: a mark that reaches into the opening moves onto what
// fills it, every other stays on the wall. Splitting the drawn marks, rather than laying them out round a new opening, leaves
// every mark the wall had where it was.
export function marksInOpening<L extends { boxes: readonly BoxSpec[] }>(lists: readonly L[], wall: HouseWall, opening: WallOpening): { outside: L[], inside: L[] } {
  const along = alongOf(wall)
  const across = wall.run === 'z' ? 0 : 2
  const reaches = (box: BoxSpec) => {
    const [run, rise] = markReach(box, along)
    return Math.abs(box.position[across] - wall.line) <= HOUSE.wallThickness
      && Math.abs(box.position[along] - opening.along) < opening.width / 2 + run
      && box.position[1] + rise > HOUSE.floorY + opening.sill && box.position[1] - rise < HOUSE.floorY + opening.head
  }
  const split = (inside: boolean) => lists.map(list => ({ ...list, boxes: list.boxes.filter(box => reaches(box) === inside) }))
  return { outside: split(false), inside: split(true) }
}

// Whether a mark moved onto what fills an opening stays while its face is cut back along the run from the opening's front end
// to `to`. Only a mark that reaches into the span the cut has taken away goes with it; one that overhangs the opening onto the
// wall stays while the fill is whole.
export function markClearOfCut(box: BoxSpec, wall: HouseWall, opening: WallOpening, to: number): boolean {
  const along = alongOf(wall)
  const [run, rise] = markReach(box, along)
  const end = opening.along + opening.width / 2
  return to >= end || box.position[along] + run <= to || box.position[along] - run >= end
    || box.position[1] + rise <= HOUSE.floorY + opening.sill || box.position[1] - rise >= HOUSE.floorY + opening.head
}
