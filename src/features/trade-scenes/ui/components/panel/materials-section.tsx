'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'

import { HOME_PROFILE_CHOICES } from '@/features/trade-scenes/constants/home-profile-choices'
import { PROFILE_COPY, ROOF_TYPE_LABELS, STRUCTURE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { PROFILE_ROOF_TYPES, UNKNOWN_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { useSetProperty } from '@/features/trade-scenes/hooks/use-set-property'
import { fromChoice, toChoice, withUnknown } from '@/features/trade-scenes/lib/profile-choice'
import { FieldLabelRow } from '@/features/trade-scenes/ui/components/fields/field-label-row'
import { HvacGlyph } from '@/features/trade-scenes/ui/components/fields/glyphs/hvac-glyph'
import { RoofGlyph } from '@/features/trade-scenes/ui/components/fields/glyphs/roof-glyph'
import { NotSureLink } from '@/features/trade-scenes/ui/components/fields/not-sure-link'
import { ScaleField } from '@/features/trade-scenes/ui/components/fields/scale-field'
import { TrayField } from '@/features/trade-scenes/ui/components/fields/tray-field'
import { TrayGroup } from '@/features/trade-scenes/ui/components/fields/tray-group'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { roofFormOf } from '@/shared/modules/construction/core/lib/roof-form-of'

// What the home has now and an upgrade can swap. The roof's form, set under Structure, decides which materials it can take.
export function MaterialsSection() {
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const setProperty = useSetProperty()
  const roofForm = roofFormOf(property.roofType)
  const roofTypes = withUnknown(
    PROFILE_ROOF_TYPES.filter(type => roofForm === null || roofFormOf(type) === roofForm),
    ROOF_TYPE_LABELS,
    PROFILE_COPY.unknown,
  )
  const windows = toChoice(property.windowsType)

  return (
    <TrayGroup>
      <div className="grid divide-y divide-border *:py-2.5">
        {roofForm === 'low-slope'
          ? (
              // A flat roof takes one material, so there is nothing to open: a closed tray's row without its chevron. The
              // inner box carries the row's height, as a tray's trigger does, so the section's padding stays outside it.
              <div>
                <div className="flex min-h-9 items-center">
                  <FieldLabelRow
                    label={STRUCTURE_COPY.roofMaterial}
                    action={(
                      <span className="inline-flex items-baseline gap-1.5 text-sm font-bold text-foreground">
                        <span className="flex self-center"><RoofGlyph type="flat" /></span>
                        {STRUCTURE_COPY.flatRoof}
                      </span>
                    )}
                  />
                </div>
              </div>
            )
          : (
              <TrayField
                id="roof-material"
                label={STRUCTURE_COPY.roofMaterial}
                value={toChoice(property.roofType)}
                {...roofTypes}
                glyph={option => option === UNKNOWN_CHOICE ? null : <RoofGlyph type={option} />}
                onChange={choice => setProperty({ roofType: fromChoice(choice) })}
              />
            )}
        <SegmentedField
          size="slim"
          label={PROFILE_COPY.windowsType}
          value={windows}
          {...HOME_PROFILE_CHOICES.windowsType}
          labelAction={(
            <span className="inline-flex items-baseline gap-1.5">
              {windows !== UNKNOWN_CHOICE && <span className="text-sm font-bold text-foreground">{HOME_PROFILE_CHOICES.windowsType.labels[windows]}</span>}
              <NotSureLink pressed={windows === UNKNOWN_CHOICE} onPress={() => setProperty({ windowsType: null })} />
            </span>
          )}
          onChange={choice => setProperty({ windowsType: fromChoice(choice) })}
        />
        <ScaleField label={PROFILE_COPY.insulationLevel} value={toChoice(property.insulationLevel)} {...HOME_PROFILE_CHOICES.insulationLevel} onChange={choice => setProperty({ insulationLevel: fromChoice(choice) })} />
        <TrayField
          id="hvac-type"
          label={PROFILE_COPY.hvacType}
          value={toChoice(property.hvacType)}
          {...HOME_PROFILE_CHOICES.hvacType}
          glyph={option => option === UNKNOWN_CHOICE ? null : <HvacGlyph type={option} />}
          onChange={choice => setProperty({ hvacType: fromChoice(choice) })}
        />
        <TrayField
          id="hvac-components"
          label={PROFILE_COPY.hvacComponents}
          value={toChoice(property.hvacComponents)}
          {...HOME_PROFILE_CHOICES.hvacComponents}
          glyph={option => option === UNKNOWN_CHOICE ? null : <HvacGlyph type={option} />}
          onChange={choice => setProperty({ hvacComponents: fromChoice(choice) })}
        />
      </div>
    </TrayGroup>
  )
}
