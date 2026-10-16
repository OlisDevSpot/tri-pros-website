'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { SlidersHorizontalIcon } from 'lucide-react'

import { HOME_PROFILE_CHOICES } from '@/features/trade-scenes/constants/home-profile-choices'
import { PROFILE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { fromChoice, toChoice } from '@/features/trade-scenes/lib/profile-choice'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { Button } from '@/shared/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'
import { Separator } from '@/shared/components/ui/separator'

export function HomeProfilePopover() {
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const household = useSceneInputs((state: TradeSceneInputs) => state.household)
  const inputs = useSceneInputsApi<TradeSceneInputs>()

  const setProperty = (patch: Partial<TradeSceneInputs['property']>) => inputs.setState(state => ({ property: { ...state.property, ...patch } }))
  const setHousehold = (patch: Partial<TradeSceneInputs['household']>) => inputs.setState(state => ({ household: { ...state.household, ...patch } }))

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" className="min-h-11">
          <SlidersHorizontalIcon aria-hidden />
          {PROFILE_COPY.trigger}
        </Button>
      </PopoverTrigger>
      {/* Scoped dark like the stage it opens over, since the portal leaves the stage's scope. */}
      <PopoverContent align="end" collisionPadding={16} className="dark grid max-h-(--radix-popover-content-available-height) w-[min(28rem,calc(100vw-2rem))] gap-5 overflow-y-auto p-5 text-foreground">
        <p className="text-sm text-muted-foreground">{PROFILE_COPY.intro}</p>

        <section className="grid gap-4">
          <h2 className="text-sm font-semibold">{PROFILE_COPY.home}</h2>
          <SegmentedField label={PROFILE_COPY.roofType} value={toChoice(property.roofType)} {...HOME_PROFILE_CHOICES.roofType} columns={3} onChange={choice => setProperty({ roofType: fromChoice(choice) })} />
          <SegmentedField label={PROFILE_COPY.yearBuilt} value={toChoice(property.yearBuilt)} {...HOME_PROFILE_CHOICES.yearBuilt} columns={3} onChange={choice => setProperty({ yearBuilt: fromChoice(choice) })} />
          <SegmentedField label={PROFILE_COPY.insulationLevel} value={toChoice(property.insulationLevel)} {...HOME_PROFILE_CHOICES.insulationLevel} onChange={choice => setProperty({ insulationLevel: fromChoice(choice) })} />
          <SegmentedField label={PROFILE_COPY.foundationType} value={toChoice(property.foundationType)} {...HOME_PROFILE_CHOICES.foundationType} onChange={choice => setProperty({ foundationType: fromChoice(choice) })} />
          <SegmentedField label={PROFILE_COPY.hvacType} value={toChoice(property.hvacType)} {...HOME_PROFILE_CHOICES.hvacType} onChange={choice => setProperty({ hvacType: fromChoice(choice) })} />
          <SegmentedField label={PROFILE_COPY.hvacComponents} value={toChoice(property.hvacComponents)} {...HOME_PROFILE_CHOICES.hvacComponents} onChange={choice => setProperty({ hvacComponents: fromChoice(choice) })} />
          <SegmentedField label={PROFILE_COPY.windowsType} value={toChoice(property.windowsType)} {...HOME_PROFILE_CHOICES.windowsType} onChange={choice => setProperty({ windowsType: fromChoice(choice) })} />
        </section>

        <Separator />

        <section className="grid gap-4">
          <h2 className="text-sm font-semibold">{PROFILE_COPY.residents}</h2>
          <SegmentedField label={PROFILE_COPY.householdType} value={toChoice(household.type)} {...HOME_PROFILE_CHOICES.householdType} columns={3} onChange={choice => setHousehold({ type: fromChoice(choice) })} />
          <SegmentedField label={PROFILE_COPY.ageGroup} value={toChoice(household.ageGroup)} {...HOME_PROFILE_CHOICES.ageGroup} columns={3} onChange={choice => setHousehold({ ageGroup: fromChoice(choice) })} />
        </section>
      </PopoverContent>
    </Popover>
  )
}
