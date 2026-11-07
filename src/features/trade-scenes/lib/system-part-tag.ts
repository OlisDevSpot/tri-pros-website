import type { SystemLit, SystemPartId, SystemPartTagData } from '@/features/trade-scenes/types'

import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'

interface SystemPartTagOptions {
  overFront?: boolean
}

type SystemPartTag = Readonly<SystemPartTagData & { scenePart: SystemPartId }>

interface WallSkin {
  bare: boolean
  color: string
  tag: SystemPartTag
  finish: SystemPartTag
}

const TAGS = new Map<string, SystemPartTag>()

// The `userData` of a group whose meshes draw one system part. A group's userData is one object, so this always goes on a
// group of its own, never merged into a thermal or fade tag. Cached, so a re-render hands R3F the same object.
export function systemPartTag(id: SystemPartId, { overFront = false }: SystemPartTagOptions = {}): SystemPartTag {
  const key = overFront ? `${id} over-front` : id
  let tag = TAGS.get(key)
  if (!tag) {
    tag = Object.freeze(overFront ? { scenePart: id, overFront: true as const } : { scenePart: id })
    TAGS.set(key, tag)
  }
  return tag
}

// Every body surface the paint coats (the walls, the gables, the parapets, the raised foundation's skirt, the garage) is the
// wall's skin, and its finish and its paint share that one face: with the finish picked up close it shows its bare base coat
// under the finish's tag, otherwise the paint's colour under the paint's. The paint's wear marks are the finish's story, so
// they go under `finish`, lit on the bare coat and dimmed under a Paint pick.
export function wallSkin(lit: SystemLit | null, paintColor: string): WallSkin {
  const finish = systemPartTag(lit?.shown.has('siding') ? 'siding' : 'stucco')
  const bare = lit?.system === 'walls' && lit.emphasized === finish.scenePart
  return { bare, color: bare ? WEAR_LOOKS.paint.peeling.bareStucco : paintColor, tag: bare ? finish : systemPartTag('paint'), finish }
}
