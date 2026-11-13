'use client'

import type { GutterFlow } from '@/features/trade-scenes/types'

import { DOWNSPOUTS, GUTTER_OUT } from '@/features/trade-scenes/constants/home-geometry'
import { HOME_RAIN } from '@/features/trade-scenes/constants/home-life'
import { WEAR_LOOKS } from '@/features/trade-scenes/constants/wear-looks'
import { gutterRunSpans } from '@/features/trade-scenes/lib/gutter-run'
import { RAIN } from '@/shared/components/scene/constants/rain'
import { RainField } from '@/shared/components/scene/ui/rain-field'

interface HomeRainProps {
  running: boolean
  /** What the roof's water does at its gutter: the downspouts run unless it spills over the front. */
  flow: GutterFlow
  /** Where the gutter sits in the world, which is above where it is drawn when the foundation lifts the house. */
  gutterTop: number
  lowSlope: boolean
}

// The same density in every field, whatever its size: a field's streak count is its share of the field's full count.
function intensityOf(box: readonly [number, number, number]): number {
  return Math.min(1, (box[0] * box[1] * box[2] * HOME_RAIN.density) / RAIN.maxStreaks)
}

const middle = (span: readonly [number, number]) => (span[0] + span[1]) / 2

export function HomeRain({ running, flow, gutterTop, lowSlope }: HomeRainProps) {
  const spouts = flow === 'draining' || flow === 'dripping' ? DOWNSPOUTS[lowSlope ? 'lowSlope' : 'pitched'].at : []
  const [, spoutHeight] = HOME_RAIN.spout.box
  const column = (width: number, depth: number): [number, number, number] => [width, gutterTop, depth]
  const sagLow = flow === 'dripping' ? gutterRunSpans('worn').sagLow : null
  const spill = flow === 'overflowing' ? gutterRunSpans('failing').pulled : null
  return (
    <group>
      {HOME_RAIN.fields.map(field => (
        <RainField key={field.position.join(',')} box={field.box} position={field.position} intensity={intensityOf(field.box)} running={running} />
      ))}
      {spouts.map(([x, z]) => (
        <RainField key={`${x},${z}`} box={HOME_RAIN.spout.box} position={[x, spoutHeight / 2, z]} intensity={HOME_RAIN.spout.intensity} running={running} />
      ))}
      {sagLow !== null && (
        <RainField box={column(HOME_RAIN.drip.width, HOME_RAIN.drip.width)} position={[sagLow, gutterTop / 2, GUTTER_OUT]} intensity={HOME_RAIN.drip.intensity} running={running} />
      )}
      {spill && (
        <RainField box={column(spill[1] - spill[0], HOME_RAIN.drip.width)} position={[middle(spill), gutterTop / 2, GUTTER_OUT + WEAR_LOOKS.gutter.pulled.out]} intensity={HOME_RAIN.overflow.intensity} running={running} />
      )}
    </group>
  )
}
