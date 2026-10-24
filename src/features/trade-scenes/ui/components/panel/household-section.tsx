'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { HOME_PROFILE_CHOICES } from '@/features/trade-scenes/constants/home-profile-choices'
import { PROFILE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { UNKNOWN_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { fromChoice, toChoice } from '@/features/trade-scenes/lib/profile-choice'
import { HouseholdGlyph } from '@/features/trade-scenes/ui/components/fields/glyphs/household-glyph'
import { ScaleField } from '@/features/trade-scenes/ui/components/fields/scale-field'
import { TrayField } from '@/features/trade-scenes/ui/components/fields/tray-field'
import { TrayGroup } from '@/features/trade-scenes/ui/components/fields/tray-group'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'

// The scene casts its residents from these two answers, so a pick shows in the house at once.
export function HouseholdSection() {
  const household = useSceneInputs((state: TradeSceneInputs) => state.household)
  const inputs = useSceneInputsApi<TradeSceneInputs>()

  const setHousehold = (patch: Partial<TradeSceneInputs['household']>) => inputs.setState(state => ({ household: { ...state.household, ...patch } }))

  return (
    <TrayGroup>
      <div className="grid divide-y divide-border *:py-2.5">
        <TrayField
          id="household-type"
          label={PROFILE_COPY.householdType}
          value={toChoice(household.type)}
          {...HOME_PROFILE_CHOICES.householdType}
          glyph={option => option === UNKNOWN_CHOICE ? null : <HouseholdGlyph type={option} />}
          onChange={choice => setHousehold({ type: fromChoice(choice) })}
        />
        <ScaleField label={PROFILE_COPY.ageGroup} value={toChoice(household.ageGroup)} {...HOME_PROFILE_CHOICES.ageGroup} onChange={choice => setHousehold({ ageGroup: fromChoice(choice) })} />
      </div>
    </TrayGroup>
  )
}
