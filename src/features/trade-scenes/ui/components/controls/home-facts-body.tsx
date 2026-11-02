'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { useId } from 'react'

import { CONTROLS_CLASSES } from '@/features/trade-scenes/constants/controls-classes'
import { HOME_PROFILE_CHOICES } from '@/features/trade-scenes/constants/home-profile-choices'
import { CONTROLS_COPY, PROFILE_COPY, ROOF_FORM_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { UNKNOWN_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { useApplySceneChange } from '@/features/trade-scenes/hooks/use-apply-scene-change'
import { fromChoice, toChoice, withUnknown } from '@/features/trade-scenes/lib/profile-choice'
import { ChoicePill } from '@/features/trade-scenes/ui/components/controls/choice-pill'
import { FactRow } from '@/features/trade-scenes/ui/components/controls/fact-row'
import { HomeFactsTabs } from '@/features/trade-scenes/ui/components/controls/home-facts-tabs'
import { ScaleField } from '@/features/trade-scenes/ui/components/fields/scale-field'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { TabsContent } from '@/shared/components/ui/tabs'
import { customerAgeGroups } from '@/shared/constants/enums/customers'
import { CLIMATE_LABELS, CLIMATES } from '@/shared/modules/construction/core/constants/climate-presets'
import { ROOF_FORMS } from '@/shared/modules/construction/core/constants/roof-forms'
import { roofFormOf } from '@/shared/modules/construction/core/lib/roof-form-of'

// Not sure records null, so a fact left at it stays missing. A home always has a roof form and sits coastal or inland,
// so those two offer no Not sure and an unset one simply has nothing pressed; Age group keeps its scale, as the card's.
export function HomeFactsBody() {
  const { shape } = useSceneVisibleArea()
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const household = useSceneInputs((state: TradeSceneInputs) => state.household)
  const climate = useSceneInputs((state: TradeSceneInputs) => state.climate)
  const applyChange = useApplySceneChange()
  const ageLabelId = useId()
  const roofForms = withUnknown(ROOF_FORMS, ROOF_FORM_LABELS, PROFILE_COPY.unknown)
  const climates = withUnknown(CLIMATES, CLIMATE_LABELS, PROFILE_COPY.unknown)
  const foundation = toChoice(property.foundationType)
  const roofForm = toChoice(roofFormOf(property.roofType))
  const householdType = toChoice(household.type)
  const ageGroup = toChoice(household.ageGroup)
  const climateChoice = toChoice(climate)
  const shown = <T extends string>(choice: T, labels: Record<T, string>) => choice === UNKNOWN_CHOICE ? null : labels[choice]
  const panel = 'min-h-50 pt-1'
  const soonTiles = (tiles: readonly { title: string, hint: string }[]) => (
    <div className="grid gap-2 pt-2.5">
      {tiles.map(tile => (
        <div key={tile.title} data-soon-tile className="grid gap-0.5 rounded-[10px] border border-dashed border-border-strong px-3 py-2.5">
          <span data-soon-title className="text-sm font-bold">{tile.title}</span>
          <span className="text-xs text-muted-foreground">{tile.hint}</span>
        </div>
      ))}
    </div>
  )

  return (
    <div className={CONTROLS_CLASSES.body}>
      {shape !== 'landscape' && <HomeFactsTabs />}
      <TabsContent value="main" className={panel}>
        <FactRow id="foundation" label={PROFILE_COPY.foundationType} value={shown(foundation, HOME_PROFILE_CHOICES.foundationType.labels)}>
          <ChoicePill
            label={PROFILE_COPY.foundationType}
            value={foundation}
            {...HOME_PROFILE_CHOICES.foundationType}
            onChange={choice => applyChange({ kind: 'property', patch: { foundationType: fromChoice(choice) } })}
          />
        </FactRow>
        <FactRow id="roof-form" label={CONTROLS_COPY.facts.roofForm} value={shown(roofForm, roofForms.labels)}>
          <ChoicePill
            label={CONTROLS_COPY.facts.roofForm}
            value={roofForm}
            options={ROOF_FORMS}
            labels={roofForms.labels}
            onChange={choice => applyChange({ kind: 'roof-form', form: fromChoice(choice) })}
          />
        </FactRow>
      </TabsContent>
      <TabsContent value="household" className={panel}>
        <FactRow id="household" label={PROFILE_COPY.householdType} value={shown(householdType, HOME_PROFILE_CHOICES.householdType.labels)}>
          <ChoicePill
            label={PROFILE_COPY.householdType}
            value={householdType}
            {...HOME_PROFILE_CHOICES.householdType}
            onChange={choice => applyChange({ kind: 'household', patch: { type: fromChoice(choice) } })}
          />
        </FactRow>
        <FactRow id="age-group" label={PROFILE_COPY.ageGroup} labelId={ageLabelId} value={shown(ageGroup, HOME_PROFILE_CHOICES.ageGroup.labels)}>
          <ScaleField
            labelledBy={ageLabelId}
            label={PROFILE_COPY.ageGroup}
            value={ageGroup}
            options={customerAgeGroups}
            labels={HOME_PROFILE_CHOICES.ageGroup.labels}
            onChange={choice => applyChange({ kind: 'household', patch: { ageGroup: fromChoice(choice) } })}
          />
        </FactRow>
      </TabsContent>
      <TabsContent value="area" className={panel}>
        <FactRow id="climate" label={CONTROLS_COPY.facts.climate} value={shown(climateChoice, climates.labels)}>
          <ChoicePill
            label={CONTROLS_COPY.facts.climate}
            value={climateChoice}
            options={CLIMATES}
            labels={climates.labels}
            // The pill offers only the two climates, so a pick is never Not sure.
            onChange={choice => applyChange({ kind: 'climate', climate: fromChoice(choice)! })}
          />
        </FactRow>
        {soonTiles(CONTROLS_COPY.facts.soonTiles.area)}
      </TabsContent>
      <TabsContent value="lot" className={panel}>
        {soonTiles(CONTROLS_COPY.facts.soonTiles.lot)}
      </TabsContent>
    </div>
  )
}
