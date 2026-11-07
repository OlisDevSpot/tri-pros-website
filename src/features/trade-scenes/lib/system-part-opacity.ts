import type { SystemLit, SystemPartTagData } from '@/features/trade-scenes/types'

import { LOOK_INSIDE } from '@/features/trade-scenes/constants/look-inside'

// A piece only the Complete house draws takes the ghost even when its part is lit: the system shows on what is always
// there (the near slope's kept run, the back slope), never on what a home view cuts away. A piece marked over the front is
// the exception: the door frame is trim, and the framed window is the windows' own, each lit with its system while the front
// wall it stands on fades.
export function systemPartOpacity(tag: SystemPartTagData, completeOnly: boolean, lit: SystemLit, ghost: number): number {
  const part = tag.scenePart
  if (part === undefined || (completeOnly && tag.overFront !== true) || !lit.shown.has(part)) {
    return ghost
  }
  return lit.emphasized !== null && lit.emphasized !== part ? LOOK_INSIDE.dimmedOpacity : 1
}
