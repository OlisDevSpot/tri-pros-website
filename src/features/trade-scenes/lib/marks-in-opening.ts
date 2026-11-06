import type { BoxSpec, HouseWall, WallOpening } from '@/features/trade-scenes/types'

import { HOUSE } from '@/features/trade-scenes/constants/home-geometry'

// The marks on the walls split by an opening held through one of them: a mark whose middle stands in the opening moves onto
// what fills it, every other stays on the wall. Splitting the drawn marks, rather than laying them out round a new opening,
// leaves every mark the wall had where it was.
export function marksInOpening<L extends { boxes: readonly BoxSpec[] }>(lists: readonly L[], wall: HouseWall, opening: WallOpening): { outside: L[], inside: L[] } {
  const [along, across] = wall.run === 'z' ? [2, 0] : [0, 2]
  const within = (box: BoxSpec) => Math.abs(box.position[across] - wall.line) <= HOUSE.wallThickness
    && Math.abs(box.position[along] - opening.along) < opening.width / 2
    && box.position[1] > HOUSE.floorY + opening.sill && box.position[1] < HOUSE.floorY + opening.head
  const split = (inside: boolean) => lists.map(list => ({ ...list, boxes: list.boxes.filter(box => within(box) === inside) }))
  return { outside: split(false), inside: split(true) }
}
