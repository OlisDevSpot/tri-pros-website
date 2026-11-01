import type { WeatherSky } from '@/features/trade-scenes/types'
import type { Weather } from '@/shared/modules/construction/core/types'

// Each weather is a time of day as much as a sky: normal is a soft clear afternoon, summer is the hard afternoon sun,
// winter a cold blue evening with the rooms lit warm, rain a flat overcast that wets the yard.
export const WEATHER_SKIES = {
  // A clear, soft day, short of summer's peak glare: a cleaner blue sky and a cool horizon where summer's is a warm haze.
  // Tuned by eye against summer's still.
  normal: {
    sky: { top: '#84b9e4', horizon: '#dee6e2' },
    sun: { day: 288, hour: 16.5, minElevation: 0, color: '#fff6e6', intensity: 1.8 },
    fill: { sky: '#d6e6f2', ground: '#c8c0a6', intensity: 0.9 },
    bounce: { color: '#efe0c4', intensity: 0.55 },
    environment: { color: '#f6f4ec', intensity: 0.45 },
    fog: { near: 40, far: 95 },
    ground: { color: '#8fa35c', roughness: 0.95 },
    windowGlow: 0,
    roomLight: 0,
  },
  summer: {
    sky: { top: '#7fb0dc', horizon: '#ecdcc0' },
    sun: { day: 196, hour: 15, minElevation: 0, color: '#fff0d4', intensity: 2.5 },
    fill: { sky: '#cfe2f1', ground: '#cdbd9f', intensity: 0.85 },
    bounce: { color: '#f2d9b0', intensity: 0.7 },
    environment: { color: '#fff4e2', intensity: 0.45 },
    fog: { near: 40, far: 95 },
    ground: { color: '#8a9c55', roughness: 0.95 },
    windowGlow: 0,
    roomLight: 0,
  },
  winter: {
    sky: { top: '#16223f', horizon: '#56688f' },
    sun: { day: 15, hour: 17, minElevation: 28, color: '#a9bce0', intensity: 0.75 },
    fill: { sky: '#3d5379', ground: '#2a2d3a', intensity: 0.7 },
    bounce: { color: '#8396bd', intensity: 0.2 },
    environment: { color: '#6f86b3', intensity: 0.35 },
    fog: { near: 34, far: 85 },
    ground: { color: '#7a8a5c', roughness: 0.95 },
    windowGlow: 1.4,
    roomLight: 5,
  },
  rain: {
    sky: { top: '#7f8a93', horizon: '#b8bec2' },
    sun: { day: 288, hour: 13, minElevation: 0, color: '#e3e7ea', intensity: 0.95 },
    fill: { sky: '#c3cad0', ground: '#5d6358', intensity: 1.15 },
    bounce: { color: '#c9cdc8', intensity: 0.45 },
    environment: { color: '#d5dade', intensity: 0.45 },
    fog: { near: 26, far: 70 },
    ground: { color: '#62744f', roughness: 0.55 },
    windowGlow: 0.25,
    roomLight: 1.5,
  },
} as const satisfies Record<Weather, WeatherSky>

// The sky dome around the lot, the sun light's distance from the lot's centre, and the shadow map's size (the shadow camera is fitted to the lot).
export const SKY_RIG = { domeRadius: 95, shadowMapSize: 2048, sunDistance: 60 } as const

// Below and in front of the house, aimed up at it: the yard's bounce, which lights the attic's undersides through the open slope.
export const BOUNCE_POSITION = [-3, -6, 14] as const
