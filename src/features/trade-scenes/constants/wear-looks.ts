import type { Wear } from '@/shared/modules/construction/core/constants/enums'

export const WEAR_AMOUNT = { new: 0, good: 0.25, fair: 0.5, worn: 0.75, failing: 1 } satisfies Record<Wear, number>

// Hand-tuned working numbers, set by eye against the scene. Colours are the Worn look; Failing goes a third past them. Strengths
// are what a part draws at Worn, scaled by wear / WEAR_AMOUNT.worn.
export const WEAR_LOOKS = {
  window: {
    frame: '#a39a8c',
    glass: '#b9c3c0',
    glassRoughness: 0.42,
    glassOpacity: 0.58,
  },
  paint: {
    // Chalk reads as lighter and greyer, not darker.
    chalk: '#d2c9b6',
    crackCount: 7,
    crackColor: '#8d7f6a',
  },
  condenser: {
    dust: '#b3a58b',
    // Share of the dust tone each case colour takes at Worn.
    case: 0.55,
    grille: 0.35,
  },
  ducts: {
    dull: '#8d8b86',
    sag: 0.11,
    roughness: 0.95,
  },
  newDucts: {
    silver: '#e3e7ea',
    r8Girth: 1.18,
    roughness: 0.28,
    metalness: 0.7,
  },
  crawlBattSag: 0.07,
} as const
