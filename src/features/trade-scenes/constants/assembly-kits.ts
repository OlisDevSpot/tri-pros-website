import type { HomeAnchorId } from '@/features/trade-scenes/constants/home-anchors'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { Weather } from '@/shared/modules/construction/core/types'

export interface AssemblyKit {
  anchor: HomeAnchorId
  // The weathers this kit can draw; in any other the home still shows the weather and the kit shows no flow.
  weathers: readonly Weather[]
}

// Kept free of three.js so the pure resolver and its scripts can read it; each kit's component is attached in a separate lazy map.
export const ASSEMBLY_KITS: Partial<Record<AssemblyId, AssemblyKit>> = {
  'roof-attic': { anchor: 'roof', weathers: ['summer', 'winter', 'rain'] },
}
