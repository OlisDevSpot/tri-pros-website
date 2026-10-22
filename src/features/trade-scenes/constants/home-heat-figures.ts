import type { ExteriorPaint, StartingHomeHeat, WeatherHeatEffects } from '@/features/trade-scenes/types'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { WindowsType } from '@/shared/modules/construction/core/constants/enums'
import type { HeatWeather } from '@/shared/modules/construction/core/types'

// Working numbers, tuned at the owner's review: every figure in this file is hand-set, not computed.
export const STARTING_HOME_HEAT: Record<Climate, Record<HeatWeather, StartingHomeHeat>> = {
  coastal: {
    normal: {
      readings: { 'roof': 103.9, 'attic': 92.9, 'ceiling': 76.9, 'wall-outside': 85, 'wall-inside': 77.5, 'window': 80 },
      flows: { roofSource: 0.35, roofPasses: [0.85, 0.6], wall: 0.17, window: 0.26 },
      load: 0.16,
    },
    summer: {
      readings: { 'roof': 148.3, 'attic': 123.4, 'ceiling': 78.6, 'wall-outside': 106, 'wall-inside': 79, 'window': 86 },
      flows: { roofSource: 0.85, roofPasses: [0.85, 0.6], wall: 0.4, window: 0.65 },
      load: 0.42,
    },
    winter: {
      readings: { 'roof': 40.7, 'attic': 43.7, 'ceiling': 68.5, 'wall-outside': 46, 'wall-inside': 66, 'window': 55 },
      flows: { roofSource: 0.7, roofPasses: [0.6, 0.9], wall: 0.4, window: 0.65 },
      load: 0.55,
    },
  },
  inland: {
    normal: {
      readings: { 'roof': 107.9, 'attic': 96.7, 'ceiling': 77.2, 'wall-outside': 89, 'wall-inside': 77.8, 'window': 81 },
      flows: { roofSource: 0.4, roofPasses: [0.85, 0.6], wall: 0.2, window: 0.3 },
      load: 0.19,
    },
    summer: {
      readings: { 'roof': 166.1, 'attic': 140.2, 'ceiling': 79.6, 'wall-outside': 124, 'wall-inside': 81, 'window': 92 },
      flows: { roofSource: 1, roofPasses: [0.85, 0.6], wall: 0.5, window: 0.8 },
      load: 0.55,
    },
    winter: {
      readings: { 'roof': 33.8, 'attic': 37.2, 'ceiling': 68.2, 'wall-outside': 40, 'wall-inside': 65, 'window': 50 },
      flows: { roofSource: 0.85, roofPasses: [0.6, 0.9], wall: 0.5, window: 0.8 },
      load: 0.61,
    },
  },
}

// A part id maps to its material, or 'absent' for a part drawn with no material, then to what that does in each weather.
export const PART_HEAT_EFFECTS: Readonly<Record<string, Readonly<Record<string, WeatherHeatEffects>>>> = {
  'attic-insulation': {
    'absent': {
      normal: { readings: { attic: 0.5, ceiling: 1.1 }, flows: { roofPasses: [1, 1.4] }, load: 1.3 },
      summer: { readings: { attic: 1, ceiling: 2.5 }, flows: { roofPasses: [1, 1.4] }, load: 1.3 },
      winter: { readings: { roof: 1.2, attic: 3, ceiling: -1.5 }, flows: { roofSource: 1.15, roofPasses: [1.4, 1] }, load: 1.25 },
    },
    'batts-r19': {
      normal: { readings: { attic: -0.3, ceiling: -0.45 }, flows: { roofPasses: [1, 0.8] }, load: 0.8 },
      summer: { readings: { attic: -0.7, ceiling: -1 }, flows: { roofPasses: [1, 0.8] }, load: 0.8 },
      winter: { readings: { roof: -0.8, attic: -2, ceiling: 0.5 }, flows: { roofSource: 0.85, roofPasses: [0.8, 1] }, load: 0.8 },
    },
    'batts-r30': {
      normal: { readings: { attic: -0.6, ceiling: -0.7 }, flows: { roofPasses: [1, 0.65] }, load: 0.63 },
      summer: { readings: { attic: -1.4, ceiling: -1.5 }, flows: { roofPasses: [1, 0.65] }, load: 0.63 },
      winter: { readings: { roof: -1.4, attic: -3.5, ceiling: 0.8 }, flows: { roofSource: 0.75, roofPasses: [0.65, 1] }, load: 0.63 },
    },
    'blown-r38': {
      normal: { readings: { attic: -0.9, ceiling: -0.9 }, flows: { roofPasses: [1, 0.5] }, load: 0.55 },
      summer: { readings: { attic: -2, ceiling: -2 }, flows: { roofPasses: [1, 0.5] }, load: 0.55 },
      winter: { readings: { roof: -2, attic: -5, ceiling: 1 }, flows: { roofSource: 0.6, roofPasses: [0.5, 1] }, load: 0.55 },
    },
  },
  'radiant-barrier': {
    foil: {
      normal: { readings: { attic: -6, ceiling: -0.2 }, bounce: { barrier: 0.35 }, flows: { roofPasses: [0.85, 1] }, load: 0.4 },
      summer: { readings: { attic: -13, ceiling: -0.5 }, bounce: { barrier: 0.5 }, flows: { roofPasses: [0.9, 1] }, load: 0.4 },
      winter: { flows: { roofPasses: [1, 0.85] }, load: 0.85 },
    },
  },
  'covering': {
    'cool-shingle': {
      normal: { readings: { roof: -6, attic: -2.7, ceiling: -0.15 }, bounce: { covering: 0.25 }, load: 0.78 },
      summer: { readings: { roof: -13, attic: -6, ceiling: -0.3 }, bounce: { covering: 0.3 }, load: 0.78 },
    },
    'tile': {
      normal: { readings: { roof: -5.3, attic: -1 }, flows: { roofSource: 0.85 }, load: 0.85 },
      summer: { readings: { roof: -11.7, attic: -1.8, ceiling: -0.1 }, flows: { roofSource: 0.85 }, load: 0.85 },
      winter: { readings: { attic: -0.7 } },
    },
    'wood-shake': {
      normal: { readings: { roof: 2.8, attic: 5.4, ceiling: 0.3 }, flows: { roofSource: 1.1 }, load: 1.12 },
      summer: { readings: { roof: 6.4, attic: 12.3, ceiling: 0.7 }, flows: { roofSource: 1.1 }, load: 1.12 },
      winter: { readings: { attic: -1 } },
    },
    'membrane': {
      normal: { readings: { attic: 0.8 } },
      summer: { readings: { attic: 2, ceiling: 0.1 } },
      winter: { readings: { attic: -0.2 } },
    },
    'cool-membrane': {
      normal: { readings: { roof: -21.7, attic: -13.4, ceiling: -0.8 }, bounce: { covering: 0.5 }, load: 0.3 },
      summer: { readings: { roof: -48, attic: -29.5, ceiling: -1.7 }, bounce: { covering: 0.6 }, load: 0.3 },
    },
  },
  'air-sealing': {
    sealed: {
      normal: { readings: { ceiling: -0.1 }, flows: { roofPasses: [1, 0.92] }, load: 0.95 },
      summer: { readings: { ceiling: -0.2 }, flows: { roofPasses: [1, 0.92] }, load: 0.95 },
      winter: { readings: { attic: -0.5, ceiling: 0.3 }, flows: { roofSource: 0.9 }, load: 0.9 },
    },
  },
}

export const WINDOW_HEAT_EFFECTS: Partial<Record<WindowsType, WeatherHeatEffects>> = {
  double: {
    normal: { readings: { window: -4 }, flows: { window: 0.45 }, load: 0.95 },
    summer: { readings: { window: -10 }, flows: { window: 0.45 }, load: 0.93 },
    winter: { readings: { window: 12 }, flows: { window: 0.45 }, load: 0.93 },
  },
}

export const PAINT_HEAT_EFFECTS: Partial<Record<ExteriorPaint, WeatherHeatEffects>> = {
  cool: {
    normal: { readings: { 'wall-outside': -6, 'wall-inside': -0.6 }, bounce: { wall: 0.25 }, load: 0.97 },
    summer: { readings: { 'wall-outside': -14, 'wall-inside': -1.5 }, bounce: { wall: 0.35 }, load: 0.95 },
  },
}

export const METER_LEVEL: Record<HeatWeather, number> = { normal: 0.4, summer: 1, winter: 0.5 }

// Below this a lane carries nothing worth an arrow.
export const HEAT_FLOW_STOPPED = 0.02

// Arrows per lane at flow 1, and metres per second along the lane.
export const HEAT_ARROW_SCALE = { arrowsAtFull: 5, speedAtFull: 1.2, speedAtLeast: 0.35 }

export const BOUNCE_MAX = 0.9
