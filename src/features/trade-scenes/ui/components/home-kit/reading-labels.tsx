'use client'

import type { ThermalReadings } from '@/shared/modules/construction/core/types'

import { READING_ANCHORS, SECTION_READING_IDS } from '@/features/trade-scenes/constants/home-anchors'
import { homeRoofForm } from '@/features/trade-scenes/lib/home-roof-form'
import { readingPinId } from '@/features/trade-scenes/lib/reading-pin-id'
import { readingValue } from '@/features/trade-scenes/lib/reading-value'
import { SceneAnchor } from '@/shared/components/scene/ui/scene-anchor'

interface ReadingLabelsProps {
  form: string | null
  readings: ThermalReadings
}

// Where each reading is taken; the labels themselves are DOM pins drawn over the canvas at these points.
export function ReadingLabels({ form, readings }: ReadingLabelsProps) {
  const anchors = READING_ANCHORS[homeRoofForm(form)]
  return (
    <>
      {SECTION_READING_IDS.filter(reading => readingValue(readings, reading) !== null).map(reading => (
        <SceneAnchor key={reading} id={readingPinId(reading)} position={anchors[reading]} />
      ))}
    </>
  )
}
