'use client'

import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { GARAGE_BOXES } from '@/features/trade-scenes/lib/garage-boxes'
import { systemPartTag } from '@/features/trade-scenes/lib/system-part-tag'
import { GarageGableEnd } from '@/features/trade-scenes/ui/components/home-kit/garage-gable-end'
import { MergedBoxes } from '@/features/trade-scenes/ui/components/home-kit/merged-boxes'

interface GarageProps {
  form: RoofForm
  // The house's paint, worn and chalked as colour only.
  wallColor: string
  // The house's painted trim: the garage's trim and fascia.
  trimColor: string
  // The house's covering in one plain colour, worn with it.
  roofTone: string
}

// Working colours, tuned by eye: a charcoal sectional door, its mouldings a shade darker so the panels read at a distance.
const DOOR_COLORS = { door: '#64676b', mouldings: '#46494d', fields: '#6a6d71', windows: '#1c1f23', lines: '#4a4d51' } as const

// Drawn outside the house group, so the fades and the foundation's lift never reach it. The ghost reaches it only while the
// walls are up close: its body is painted with the house and its trim and fascia are the house's trim, so they light with
// the wall's picks while its door and roof fade. Every other system stands in the house alone, so it stays solid there.
export function Garage({ form, wallColor, trimColor, roofTone }: GarageProps) {
  const boxes = GARAGE_BOXES[form]
  const flat = form === 'low-slope'
  return (
    <group>
      <group userData={systemPartTag('paint')}>
        <MergedBoxes boxes={boxes.body} color={wallColor} roughness={0.95} castShadow receiveShadow />
        {!flat && <GarageGableEnd color={wallColor} />}
      </group>
      <group userData={systemPartTag('eaves-trim')}>
        <MergedBoxes boxes={boxes.trim} color={trimColor} radius={0.01} roughness={0.9} castShadow receiveShadow />
        {!flat && <MergedBoxes boxes={boxes.fascia} color={trimColor} roughness={0.9} castShadow />}
      </group>
      <MergedBoxes boxes={boxes.door} color={DOOR_COLORS.door} roughness={0.6} receiveShadow />
      <MergedBoxes boxes={boxes.doorMouldings} color={DOOR_COLORS.mouldings} roughness={0.6} receiveShadow />
      <MergedBoxes boxes={boxes.doorFields} color={DOOR_COLORS.fields} roughness={0.6} receiveShadow />
      <MergedBoxes boxes={boxes.doorWindows} color={DOOR_COLORS.windows} roughness={0.25} metalness={0.2} />
      <MergedBoxes boxes={boxes.doorLines} color={DOOR_COLORS.lines} roughness={0.7} />
      {flat
        ? <MergedBoxes boxes={boxes.membrane} color={roofTone} roughness={0.9} receiveShadow />
        : <MergedBoxes boxes={boxes.slopes} color={roofTone} roughness={0.85} castShadow receiveShadow />}
    </group>
  )
}
