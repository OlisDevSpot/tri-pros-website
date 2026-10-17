import type { HomeAnchorId, HomeRoofForm, ReadingId } from '@/features/trade-scenes/constants/home-anchors'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { CustomerAgeGroup, HouseholdType, YearBuiltRange } from '@/shared/constants/enums/customers'
import type { AssemblyId } from '@/shared/modules/construction/core/constants/assembly-ids'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { FoundationType, HVACComponent, HVACType, InsulationLevel, RoofType, WindowsType } from '@/shared/modules/construction/core/constants/enums'
import type { Basis, PartCondition, Season, Weather } from '@/shared/modules/construction/core/types'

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

export const SCENE_VIEW_LABELS = { existing: 'Today', proposed: 'Tri Pros build' } as const satisfies Record<TradeSceneInputs['view'], string>

export const WEATHER_LABELS = { summer: 'Summer', winter: 'Winter', rain: 'Rain' } as const satisfies Record<Weather, string>

export const PANEL_COPY = {
  viewGroup: 'Today or the Tri Pros build',
  weather: 'Weather',
  climate: 'Climate',
  thermalCamera: 'Thermal camera',
  thermalCameraHint: 'See the heat the way an inspector\'s camera does.',
  work: 'Preview the work',
  workHint: 'The work shows in the Tri Pros build.',
  coolRoofHint: 'Preview a shingle or flat roof to add a cool roof.',
  // The home still shows a weather the zoomed kit cannot draw, so the panel says why the close-up has no flow.
  kitWeatherMissing: (weather: string) => `The close-up has no ${weather.toLowerCase()} view yet. The home still shows it.`,
} as const

export const PROFILE_COPY = {
  trigger: 'Home profile',
  intro: 'A meeting reads these from the customer profile. Here they show how each answer changes the home.',
  home: 'The home',
  residents: 'Who lives there',
  roofType: 'Roof',
  yearBuilt: 'Built',
  insulationLevel: 'Insulation today',
  foundationType: 'Foundation',
  hvacType: 'Heating & cooling',
  hvacComponents: 'Equipment',
  windowsType: 'Windows',
  householdType: 'Household',
  ageGroup: 'Age group',
  unknown: 'Unknown',
} as const

export const ROOF_TYPE_LABELS = { shingle: 'Shingle', tile: 'Tile', woodshake: 'Wood shake', flat: 'Flat', metal: 'Metal' } as const satisfies Record<RoofType, string>
export const YEAR_BUILT_LABELS = { 'Pre-1950': 'Before 1950', '1950-1978': '1950–1978', '1978-1998': '1978–1998', '1998-2014': '1998–2014', 'Post-2014': 'After 2014' } as const satisfies Record<YearBuiltRange, string>
export const INSULATION_LEVEL_LABELS = { low: 'Low', medium: 'Medium', high: 'High' } as const satisfies Record<InsulationLevel, string>
export const FOUNDATION_TYPE_LABELS = { raised: 'Raised', slab: 'Slab' } as const satisfies Record<FoundationType, string>
export const HVAC_TYPE_LABELS = { 'central': 'Central', 'wall-mounted': 'Wall unit', 'portable': 'Portable' } as const satisfies Record<HVACType, string>
export const HVAC_COMPONENT_LABELS = { furnace: 'Furnace', ac: 'AC', both: 'Both' } as const satisfies Record<HVACComponent, string>
export const WINDOWS_TYPE_LABELS = { single: 'Single pane', double: 'Double pane' } as const satisfies Record<WindowsType, string>
export const HOUSEHOLD_TYPE_LABELS = { 'Single man': 'Single man', 'Single woman': 'Single woman', 'Couple': 'Couple', 'Family': 'Family', 'Relatives': 'Relatives' } as const satisfies Record<HouseholdType, string>
export const AGE_GROUP_LABELS = { 'under-25': 'Under 25', '25-45': '25–45', '45-65': '45–65', '65-75': '65–75', '75-or-older': '75+' } as const satisfies Record<CustomerAgeGroup, string>

export const LOOK_COPY = {
  trigger: 'Look',
  title: 'Look',
  description: 'Choices for the owner\'s look pick. Nothing here is saved.',
  ribbonStyle: 'Heat flow',
} as const

export const SCENE_COPY = {
  label: 'The home, drawn from its profile',
  fallback: 'The 3D home cannot start on this device. The panel still tells the story.',
  loading: 'Loading the home…',
  backToHome: 'Back to the home',
} as const

// Placeholder copy until the owner's copy pass. What the zoomed close-up says about its parts.
export const PART_COPY = {
  listLabel: 'What is up there',
  peel: 'Peel it apart',
  open: 'Open it up',
  close: 'Close it up',
  // Shown beside each part: what the work does to it, in the homeowner's terms.
  condition: { retained: 'Sound', worn: 'Original', installed: 'New', absent: 'Missing' } satisfies Record<PartCondition, string>,
} as const

// What tapping each anchor opens; an anchor with no kit has no pin, so no label.
export const ANCHOR_PIN_LABELS: Partial<Record<HomeAnchorId, string>> = {
  roof: 'Inside the roof',
}

const READING_CLIMATE_PHRASE = { coastal: 'coastal', inland: 'inland' } as const satisfies Record<Climate, string>
const READING_SEASON_PHRASE = { summer: 'summer afternoon', winter: 'winter night' } as const satisfies Record<Season, string>

// Placeholder until the disclosure sign-off. Every reading is an estimate: the asterisk always opens this.
export const READING_COPY = {
  labels: {
    'pitched': { roof: 'Roof', attic: 'Attic', ceiling: 'Ceiling' },
    // A flat roof has no attic, only the joists' depth between the deck and the ceiling.
    'low-slope': { roof: 'Roof', attic: 'Joist space', ceiling: 'Ceiling' },
  } satisfies Record<HomeRoofForm, Record<ReadingId, string>>,
  unit: '°F',
  disclosureTrigger: 'How this temperature is estimated',
  disclosure: (climate: Climate, season: Season) => `Estimate for a typical ${READING_CLIMATE_PHRASE[climate]} ${READING_SEASON_PHRASE[season]}. Real temperatures vary.`,
} as const
