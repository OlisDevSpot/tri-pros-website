import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { YearBuiltRange } from '@/shared/constants/enums/customers'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { Basis, Weather } from '@/shared/modules/construction/core/types'

export const ERA_PHRASE = {
  'Pre-1950': 'before 1950',
  '1950-1978': 'between 1950 and 1978',
  '1978-1998': 'between 1978 and 1998',
  '1998-2014': 'between 1998 and 2014',
  'Post-2014': 'after 2014',
} as const satisfies Record<YearBuiltRange, string>

export interface HeadingCopy {
  eyebrow: string
  // "your" only over a recorded basis: anything else is a guess about the home, never a claim about it.
  title: Record<Basis, (eraPhrase: string) => string>
  lead: Record<TradeSceneInputs['view'], Record<Weather, string>>
}

// Placeholder copy until the owner's copy pass. The proposed lines promise no result, because the previewed scopes may change little.
export const ASSEMBLY_HEADINGS: Partial<Record<AssemblyId, HeadingCopy>> = {
  'roof-attic': {
    eyebrow: 'Roof & attic, x-rayed',
    title: {
      'recorded': () => 'What is above your ceiling',
      'era-typical': eraPhrase => `What homes built ${eraPhrase} usually hide`,
      'typical': () => 'What is above a typical ceiling',
    },
    lead: {
      existing: {
        summer: 'A summer afternoon. The sun bakes the roof, and the heat works its way down to the ceiling.',
        winter: 'A cold night. The warmth in the rooms below rises through the ceiling and out through the roof.',
        rain: 'A steady rain tests every layer, from the roof down to the ceiling.',
      },
      proposed: {
        summer: 'The same afternoon sun, with the new layers in place.',
        winter: 'The same cold night, with the new layers in place.',
        rain: 'The same steady rain, with the new layers in place.',
      },
    },
  },
}
