'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { HOME_PROFILE_CHOICES } from '@/features/trade-scenes/constants/home-profile-choices'
import { PROFILE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { CLIMATE_ICONS } from '@/features/trade-scenes/constants/scene-control-icons'
import { fromChoice, toChoice } from '@/features/trade-scenes/lib/profile-choice'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Separator } from '@/shared/components/ui/separator'
import { CLIMATE_LABELS, CLIMATES } from '@/shared/modules/construction/core/constants/climate-presets'

// Facts about the home: a meeting reads them from the customer profile, and here each answer shows what it changes.
export function HomeFacts() {
  const climate = useSceneInputs((state: TradeSceneInputs) => state.climate)
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const household = useSceneInputs((state: TradeSceneInputs) => state.household)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const residentsId = useId()

  const setProperty = (patch: Partial<TradeSceneInputs['property']>) => inputs.setState(state => ({ property: { ...state.property, ...patch } }))
  const setHousehold = (patch: Partial<TradeSceneInputs['household']>) => inputs.setState(state => ({ household: { ...state.household, ...patch } }))

  return (
    <div className="grid gap-5">
      <div className="grid gap-4">
        <SegmentedField label={PROFILE_COPY.climate} value={climate} options={CLIMATES} labels={CLIMATE_LABELS} icons={CLIMATE_ICONS} onChange={next => inputs.setState({ climate: next })} />
        <SegmentedField label={PROFILE_COPY.roofType} value={toChoice(property.roofType)} {...HOME_PROFILE_CHOICES.roofType} columns={3} onChange={choice => setProperty({ roofType: fromChoice(choice) })} />
        <SegmentedField label={PROFILE_COPY.yearBuilt} value={toChoice(property.yearBuilt)} {...HOME_PROFILE_CHOICES.yearBuilt} columns={3} onChange={choice => setProperty({ yearBuilt: fromChoice(choice) })} />
        <SegmentedField label={PROFILE_COPY.insulationLevel} value={toChoice(property.insulationLevel)} {...HOME_PROFILE_CHOICES.insulationLevel} onChange={choice => setProperty({ insulationLevel: fromChoice(choice) })} />
        <SegmentedField label={PROFILE_COPY.foundationType} value={toChoice(property.foundationType)} {...HOME_PROFILE_CHOICES.foundationType} onChange={choice => setProperty({ foundationType: fromChoice(choice) })} />
        <SegmentedField label={PROFILE_COPY.hvacType} value={toChoice(property.hvacType)} {...HOME_PROFILE_CHOICES.hvacType} onChange={choice => setProperty({ hvacType: fromChoice(choice) })} />
        <SegmentedField label={PROFILE_COPY.hvacComponents} value={toChoice(property.hvacComponents)} {...HOME_PROFILE_CHOICES.hvacComponents} onChange={choice => setProperty({ hvacComponents: fromChoice(choice) })} />
        <SegmentedField label={PROFILE_COPY.windowsType} value={toChoice(property.windowsType)} {...HOME_PROFILE_CHOICES.windowsType} onChange={choice => setProperty({ windowsType: fromChoice(choice) })} />
      </div>

      <Separator />

      <section aria-labelledby={residentsId} className="grid gap-4">
        <h2 id={residentsId} className="text-sm font-semibold">{PROFILE_COPY.residents}</h2>
        <SegmentedField label={PROFILE_COPY.householdType} value={toChoice(household.type)} {...HOME_PROFILE_CHOICES.householdType} columns={3} onChange={choice => setHousehold({ type: fromChoice(choice) })} />
        <SegmentedField label={PROFILE_COPY.ageGroup} value={toChoice(household.ageGroup)} {...HOME_PROFILE_CHOICES.ageGroup} columns={3} onChange={choice => setHousehold({ ageGroup: fromChoice(choice) })} />
      </section>
    </div>
  )
}
