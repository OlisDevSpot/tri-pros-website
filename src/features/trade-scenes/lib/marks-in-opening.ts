import type { BoxSpec, HouseWall, WallOpening } from '@/features/trade-scenes/types'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'

// The marks on the walls split by an opening held through one of them: a mark that reaches into the opening moves onto what
// fills it, every other stays on the wall. Splitting the drawn marks, rather than laying them out round a new opening, leaves
// every mark the wall had where it was. A crack or a flake is turned, so it may reach as far as its diagonal either way.
export function marksInOpening<L extends { boxes: readonly BoxSpec[] }>(lists: readonly L[], wall: HouseWall, opening: WallOpening): { outside: L[], inside: L[] } {
  const [along, across] = wall.run === 'z' ? [2, 0] : [0, 2]
  const reaches = (box: BoxSpec) => {
    const diagonal = Math.hypot(box.size[1], box.size[along]) / 2
    const [run, rise] = box.rotation ? [diagonal, diagonal] : [box.size[along] / 2, box.size[1] / 2]
    return Math.abs(box.position[across] - wall.line) <= HOUSE.wallThickness
      && Math.abs(box.position[along] - opening.along) < opening.width / 2 + run
      && box.position[1] + rise > HOUSE.floorY + opening.sill && box.position[1] - rise < HOUSE.floorY + opening.head
  }
  const split = (inside: boolean) => lists.map(list => ({ ...list, boxes: list.boxes.filter(box => reaches(box) === inside) }))
  return { outside: split(false), inside: split(true) }
}
