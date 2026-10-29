import { Color } from 'three'

import { WEAR_AMOUNT } from '@/features/trade-scenes/constants/wear-looks'

const clamp = (channel: number) => Math.min(1, Math.max(0, channel))

/** The Worn look sits at `WEAR_AMOUNT.worn`; Failing goes past it, and a channel that leaves 0..1 is clamped on its own. */
export function wornColor(fresh: string, worn: string, wear: number): string {
  const color = new Color(fresh).lerp(new Color(worn), wear / WEAR_AMOUNT.worn)
  return `#${color.setRGB(clamp(color.r), clamp(color.g), clamp(color.b)).getHexString()}`
}
