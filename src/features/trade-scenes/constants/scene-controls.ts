import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { RoofType } from '@/shared/modules/construction/core/constants/enums'
import type { Weather } from '@/shared/modules/construction/core/types'

export const SCENE_VIEWS = ['existing', 'proposed'] as const satisfies readonly TradeSceneInputs['view'][]

export const HOME_VIEWS = ['complete', 'partly-open'] as const

export const SCENE_WEATHERS = ['normal', 'summer', 'winter', 'rain'] as const satisfies readonly Weather[]

// Until the agent zooms into another assembly, the home offers the roof's work: the roof is the story the scene opens on.
export const HOME_PRIMARY_ASSEMBLY: AssemblyId = 'roof-attic'

// Radix toggle groups carry strings, so a profile field that is not on record travels as this value.
export const UNKNOWN_CHOICE = 'unknown'

// Multi-select chips are toggles, not a switch, so they keep the outline toggle's own selected fill; the group's
// joined-segment edges and corners are undone so each chip stands alone.
export const SCOPE_CHIP_CLASS = 'group/chip min-h-11 flex-none gap-1.5 rounded-full px-3.5 text-sm font-semibold shadow-xs first:rounded-full last:rounded-full data-[variant=outline]:border-l'

// The peel slider's resolution: fine enough that a slow drag reads as continuous.
export const PEEL_SLIDER_STEPS = 100

// The order a rep scans them in: the common roofs first, metal last because it draws as the nearest covering.
export const PROFILE_ROOF_TYPES = ['shingle', 'tile', 'woodshake', 'flat', 'metal'] as const satisfies readonly RoofType[]
