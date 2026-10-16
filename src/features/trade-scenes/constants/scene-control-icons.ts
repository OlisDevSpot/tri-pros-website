import type { LucideIcon } from 'lucide-react'
import type { Climate } from '@/shared/modules/construction/core/constants/climate-presets'
import type { Weather } from '@/shared/modules/construction/core/types'

import { CloudRainIcon, MountainIcon, SnowflakeIcon, SunIcon, WavesIcon } from 'lucide-react'

export const WEATHER_ICONS = { summer: SunIcon, winter: SnowflakeIcon, rain: CloudRainIcon } as const satisfies Record<Weather, LucideIcon>

export const CLIMATE_ICONS = { coastal: WavesIcon, inland: MountainIcon } as const satisfies Record<Climate, LucideIcon>
