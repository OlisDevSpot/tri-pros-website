'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { RoofForm } from '@/shared/modules/construction/core/constants/roof-forms'

import { HOME_PROFILE_CHOICES } from '@/features/trade-scenes/constants/home-profile-choices'
import { PROFILE_COPY, ROOF_FORM_LABELS, STRUCTURE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { UNKNOWN_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { useSetProperty } from '@/features/trade-scenes/hooks/use-set-property'
import { fromChoice, toChoice, withUnknown } from '@/features/trade-scenes/lib/profile-choice'
import { NotSureLink } from '@/features/trade-scenes/ui/components/fields/not-sure-link'
import { ScaleField } from '@/features/trade-scenes/ui/components/fields/scale-field'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs, useSceneInputsApi } from '@/shared/components/scene/contexts/scene-inputs-context'
import { CLIMATE_LABELS, CLIMATES } from '@/shared/modules/construction/core/constants/climate-presets'
import { ROOF_FORMS } from '@/shared/modules/construction/core/constants/roof-forms'
import { roofFormOf } from '@/shared/modules/construction/core/lib/roof-form-of'

// What no upgrade changes. The roof's form is read off its material rather than stored, so the two can never disagree.
export function StructureSection() {
  const climate = useSceneInputs((state: TradeSceneInputs) => state.climate)
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const inputs = useSceneInputsApi<TradeSceneInputs>()
  const setProperty = useSetProperty()
  const roofForm = roofFormOf(property.roofType)
  const foundation = toChoice(property.foundationType)
  const roofFormChoice = toChoice(roofForm)

  const setRoofForm = (form: RoofForm | null) => {
    if (form === null) {
      setProperty({ roofType: null })
    }
    else if (form === 'low-slope') {
      setProperty({ roofType: 'flat' })
    }
    // A pitched roof keeps its material. Coming from flat or unset, it starts as shingle, the material the scene already
    // draws for an unset roof, so the panel and the house agree until the material is picked.
    else if (roofForm !== 'pitched') {
      setProperty({ roofType: 'shingle' })
    }
  }

  return (
    <div className="grid divide-y divide-border *:py-2.5">
      {/* The picked value reads at the row's top right, as a scale's does; the row keeps the height a "Not sure" link gives. */}
      <SegmentedField
        size="slim"
        label={PROFILE_COPY.climate}
        value={climate}
        options={CLIMATES}
        labels={CLIMATE_LABELS}
        labelAction={<span className="inline-flex min-h-7 items-center text-sm font-bold text-foreground">{CLIMATE_LABELS[climate]}</span>}
        onChange={next => inputs.setState({ climate: next })}
      />
      <ScaleField label={PROFILE_COPY.yearBuilt} value={toChoice(property.yearBuilt)} {...HOME_PROFILE_CHOICES.yearBuilt} onChange={choice => setProperty({ yearBuilt: fromChoice(choice) })} />
      <SegmentedField
        size="slim"
        label={PROFILE_COPY.foundationType}
        value={foundation}
        {...HOME_PROFILE_CHOICES.foundationType}
        labelAction={(
          <span className="inline-flex items-baseline gap-1.5">
            {foundation !== UNKNOWN_CHOICE && <span className="text-sm font-bold text-foreground">{HOME_PROFILE_CHOICES.foundationType.labels[foundation]}</span>}
            <NotSureLink pressed={foundation === UNKNOWN_CHOICE} onPress={() => setProperty({ foundationType: null })} />
          </span>
        )}
        onChange={choice => setProperty({ foundationType: fromChoice(choice) })}
      />
      <SegmentedField
        size="slim"
        label={STRUCTURE_COPY.roofForm}
        value={roofFormChoice}
        {...withUnknown(ROOF_FORMS, ROOF_FORM_LABELS, PROFILE_COPY.unknown)}
        labelAction={(
          <span className="inline-flex items-baseline gap-1.5">
            {roofForm !== null && <span className="text-sm font-bold text-foreground">{ROOF_FORM_LABELS[roofForm]}</span>}
            <NotSureLink pressed={roofFormChoice === UNKNOWN_CHOICE} onPress={() => setRoofForm(null)} />
          </span>
        )}
        onChange={choice => setRoofForm(fromChoice(choice))}
      />
    </div>
  )
}
