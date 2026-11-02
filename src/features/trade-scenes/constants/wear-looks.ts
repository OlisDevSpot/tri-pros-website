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
    // The stains, all working numbers. Each alpha is a list's strength at Moderate, scaled by its level's share; sizes are
    // metres on the wall.
    splashColor: '#7d5f3f',
    splashAlpha: 0.55,
    // Each layer runs the wall's foot at its own height; a higher level stacks more, so the band darkens toward grade and climbs.
    splashLayers: [0.4, 0.22, 0.56, 0.3],
    splashCount: 3,
    streakColor: '#706153',
    streakAlpha: 0.38,
    streakWidth: [0.1, 0.3],
    streakLength: [0.5, 1.1],
    // The streaks off the eave, on top of the one or two under each sill: shorter, and alone, so they read fainter.
    eaveStreaks: 3,
    eaveLength: [0.3, 0.7],
    // A dusty layer on each sill ledge's top.
    sillDirt: '#776c5c',
    sillDirtThickness: 0.004,
    // The Condition's fade, uneven: pale soft patches, more of them on the walls the summer sun falls on.
    blotchColor: '#f3eee3',
    blotchAlpha: 0.45,
    blotchWidth: [0.7, 1.4],
    blotchAspect: [0.45, 0.8],
    blotchesPerMetre: { sunlit: 0.45, shaded: 0.15 },
    // The atlas's strength stops, from 0 to 1: the splash from grade up, the streak across its width and from its foot up, the
    // blotch from its centre out. The splash's first stop holds full strength for the thin grime line at grade.
    stainAtlas: {
      splash: [[0, 1], [0.05, 1], [0.08, 0.72], [0.4, 0.34], [1, 0]],
      streakAcross: [[0, 0], [0.3, 0.75], [0.5, 1], [0.7, 0.75], [1, 0]],
      streakDown: [[0, 0], [0.3, 0.55], [0.85, 1], [1, 0.35]],
      blotch: [[0, 0.9], [0.5, 0.8], [0.8, 0.35], [1, 0]],
    },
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
    r8Girth: 1.25,
    roughness: 0.28,
    metalness: 0.7,
  },
  crawlBattSag: 0.07,
} as const
