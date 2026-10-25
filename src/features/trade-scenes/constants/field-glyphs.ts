import type { HouseholdType } from '@/shared/constants/enums/customers'
import type { HVACComponent, HVACType, RoofType } from '@/shared/modules/construction/core/constants/enums'

// Roof and heating glyphs are line drawings on a 24-unit square, all at one stroke so they read as a set beside the labels.
export const FIELD_GLYPH_STROKE = 1.6

const ROOF_SLOPES = 'M1.6 17.6 12 7.2l10.4 10.4'

export const FIELD_GLYPHS = {
  roof: {
    shingle: [ROOF_SLOPES, 'M6.4 14h11.2M8.8 11.6h6.4'],
    tile: [ROOF_SLOPES, 'M4.8 14.8q1.6-1.92 3.2 0t3.2 0 3.2 0 3.2 0 3.2 0'],
    woodshake: [ROOF_SLOPES, 'M7.2 12.8v4M10.4 10.4v6.4M13.6 10.4v6.4M16.8 12.8v4'],
    flat: ['M2.4 11.2h19.2v6.4H2.4z'],
    metal: [ROOF_SLOPES, 'M7.2 12.8v4.8M12 8v9.6M16.8 12.8v4.8'],
  },
  hvac: {
    'central': ['M4.8 7.2h14.4a1.6 1.6 0 0 1 1.6 1.6v7.2a1.6 1.6 0 0 1-1.6 1.6H4.8a1.6 1.6 0 0 1-1.6-1.6V8.8a1.6 1.6 0 0 1 1.6-1.6z', 'M8.8 12.4a3.2 3.2 0 1 0 6.4 0a3.2 3.2 0 1 0-6.4 0'],
    'wall-mounted': ['M4 8.8h16a1.6 1.6 0 0 1 1.6 1.6v3.2a1.6 1.6 0 0 1-1.6 1.6H4a1.6 1.6 0 0 1-1.6-1.6v-3.2A1.6 1.6 0 0 1 4 8.8z', 'M4.8 12.8h14.4'],
    'portable': ['M8.8 5.6h6.4a1.6 1.6 0 0 1 1.6 1.6v8a1.6 1.6 0 0 1-1.6 1.6H8.8a1.6 1.6 0 0 1-1.6-1.6v-8a1.6 1.6 0 0 1 1.6-1.6z', 'M7.76 18.4a1.04 1.04 0 1 0 2.08 0a1.04 1.04 0 1 0-2.08 0M14.16 18.4a1.04 1.04 0 1 0 2.08 0a1.04 1.04 0 1 0-2.08 0'],
    'package-unit': ['M3.2 13.6h17.6a1.6 1.6 0 0 1 1.6 1.6v1.6a1.6 1.6 0 0 1-1.6 1.6H3.2a1.6 1.6 0 0 1-1.6-1.6v-1.6a1.6 1.6 0 0 1 1.6-1.6z', 'M9.2 8.8a2.8 2.8 0 1 0 5.6 0a2.8 2.8 0 1 0-5.6 0'],
    'furnace': ['M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z'],
    'ac': ['M2 12h20M12 2v20M20 16l-4-4 4-4M4 8l4 4-4 4M16 4l-4 4-4-4M8 20l4-4 4 4'],
    // The furnace and the AC side by side at six tenths, drawn at that size so the stroke stays the set's.
    'both': [
      'M4.5 13.5A1.5 1.5 0 0 0 6 12c0-.83-.3-1.2-.6-1.8-.64-1.28-.13-2.43 1.2-3.6.3 1.5 1.2 2.94 2.4 3.9 1.2.96 1.8 2.1 1.8 3.3a4.2 4.2 0 1 1-8.4 0c0-.69.26-1.37.6-1.8a1.5 1.5 0 0 0 1.5 1.5z',
      'M11.4 12h12M17.4 6v12M22.2 14.4l-2.4-2.4 2.4-2.4M12.6 9.6l2.4 2.4-2.4 2.4M19.8 7.2l-2.4 2.4-2.4-2.4M15 16.8l2.4-2.4 2.4 2.4',
    ],
  },
  // Filled figures, each drawn at the origin of its own 14-unit slot on a 26-unit height; a household lines them up.
  figure: {
    adult: 'M4 6a4 4 0 1 0 8 0a4 4 0 1 0-8 0M7 12h2a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4v-5a4 4 0 0 1 4-4z',
    child: 'M5 11a3 3 0 1 0 6 0a3 3 0 1 0-6 0M8 15a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3a3 3 0 0 1-3-3v-4a3 3 0 0 1 3-3z',
  },
} as const satisfies {
  roof: Record<RoofType, readonly string[]>
  hvac: Record<HVACType | HVACComponent, readonly string[]>
  figure: Record<'adult' | 'child', string>
}

export const HOUSEHOLD_FIGURES = {
  'Single man': { adults: 1, children: 0 },
  'Single woman': { adults: 1, children: 0 },
  'Couple': { adults: 2, children: 0 },
  'Family': { adults: 2, children: 2 },
  'Relatives': { adults: 3, children: 0 },
} as const satisfies Record<HouseholdType, { adults: number, children: number }>

export const HOUSEHOLD_FIGURE_SLOT = 14
export const HOUSEHOLD_FIGURE_HEIGHT = 26
