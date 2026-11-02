'use client'

import type { ProfileChoices } from '@/features/trade-scenes/lib/profile-choice'
import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { DuctMaterial } from '@/shared/modules/construction/core/constants/enums'
import type { HomeMaterialId } from '@/shared/modules/construction/core/constants/home-material-ids'

import { HOME_PROFILE_CHOICES } from '@/features/trade-scenes/constants/home-profile-choices'
import { HOME_MATERIAL_LABELS, HOME_MATERIALS_COPY, PROFILE_COPY, ROOF_TYPE_LABELS, STRUCTURE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { PROFILE_ROOF_TYPES, UNKNOWN_CHOICE } from '@/features/trade-scenes/constants/scene-controls'
import { useSceneTargets } from '@/features/trade-scenes/hooks/use-scene-targets'
import { useSetHomeMaterial } from '@/features/trade-scenes/hooks/use-set-home-material'
import { useSetProperty } from '@/features/trade-scenes/hooks/use-set-property'
import { hasOutdoorUnit } from '@/features/trade-scenes/lib/has-outdoor-unit'
import { fromChoice, toChoice, withUnknown } from '@/features/trade-scenes/lib/profile-choice'
import { FieldLabelRow } from '@/features/trade-scenes/ui/components/fields/field-label-row'
import { HvacGlyph } from '@/features/trade-scenes/ui/components/fields/glyphs/hvac-glyph'
import { RoofGlyph } from '@/features/trade-scenes/ui/components/fields/glyphs/roof-glyph'
import { ScaleField } from '@/features/trade-scenes/ui/components/fields/scale-field'
import { SlimPairValue } from '@/features/trade-scenes/ui/components/fields/slim-pair-value'
import { TrayField } from '@/features/trade-scenes/ui/components/fields/tray-field'
import { TrayGroup } from '@/features/trade-scenes/ui/components/fields/tray-group'
import { PaintWearFields } from '@/features/trade-scenes/ui/components/panel/paint-wear-fields'
import { SegmentedField } from '@/features/trade-scenes/ui/components/panel/segmented-field'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { HOME_MATERIALS } from '@/shared/modules/construction/core/constants/home-materials'
import { roofFormOf } from '@/shared/modules/construction/core/lib/roof-form-of'

// A slim pair with its value and "Not sure" in the label row, which writes null.
function slimPair<T extends string>(label: string, choices: ProfileChoices<T>, recorded: T | null, write: (next: T | null) => void) {
  const value = toChoice(recorded)
  return (
    <SegmentedField
      size="slim"
      label={label}
      value={value}
      {...choices}
      labelAction={(
        <SlimPairValue
          label={value === UNKNOWN_CHOICE ? null : choices.labels[value]}
          notSure={{ pressed: value === UNKNOWN_CHOICE, onPress: () => write(null) }}
        />
      )}
      onChange={choice => write(fromChoice(choice))}
    />
  )
}

// R-8 is an upgrade, never what the home has.
const EXISTING_DUCTS: ProfileChoices<DuctMaterial> = { ...HOME_PROFILE_CHOICES.ducts, options: HOME_PROFILE_CHOICES.ducts.options.filter(choice => choice !== 'r8-flex') }

export function MaterialChoices({ id }: { id: HomeMaterialId }) {
  const property = useSceneInputs((state: TradeSceneInputs) => state.property)
  const materials = useSceneInputs((state: TradeSceneInputs) => state.homeMaterials)
  const { home } = useSceneTargets()
  const setProperty = useSetProperty()
  const setHomeMaterial = useSetHomeMaterial()
  const roofForm = roofFormOf(property.roofType)
  const roofTypes = withUnknown(
    PROFILE_ROOF_TYPES.filter(type => roofForm === null || roofFormOf(type) === roofForm),
    ROOF_TYPE_LABELS,
    PROFILE_COPY.unknown,
  )
  const option = (field: 'exteriorPaint' | 'ducts' | 'crawlInsulation' | 'windowsType' | 'insulationLevel') => (value: string | null) => setHomeMaterial({ kind: 'option', field, value })

  const recordedOption = HOME_MATERIALS[id].replaceable !== null && home[id]?.optionBasis === 'recorded'
  const hasAc = hasOutdoorUnit(property.hvacType, property.hvacComponents) || property.hvacType === 'package-unit'

  return (
    <TrayGroup>
      <div className="grid gap-3 pt-1 *:first:pt-0">
        {id === 'roof' && (
          <>
            {roofForm === 'low-slope'
              ? (
                  // A flat roof takes one material, so there is nothing to open: a closed tray's row without its chevron.
                  <div className="flex min-h-9 items-center">
                    <FieldLabelRow
                      label={STRUCTURE_COPY.roofMaterial}
                      action={(
                        <span className="inline-flex items-baseline gap-1.5 text-sm font-bold text-foreground">
                          <span className="flex self-center"><RoofGlyph type="flat" /></span>
                          {ROOF_TYPE_LABELS.flat}
                        </span>
                      )}
                    />
                  </div>
                )
              : (
                  <TrayField
                    id="roof-material"
                    label={STRUCTURE_COPY.roofMaterial}
                    value={toChoice(property.roofType)}
                    {...roofTypes}
                    glyph={choice => choice === UNKNOWN_CHOICE ? null : <RoofGlyph type={choice} />}
                    onChange={choice => setProperty({ roofType: fromChoice(choice) })}
                  />
                )}
            {slimPair(HOME_MATERIALS_COPY.gutters, HOME_PROFILE_CHOICES.gutters, materials.gutters, gutters => setHomeMaterial({ kind: 'fact', patch: { gutters } }))}
          </>
        )}
        {id === 'attic-insulation' && (
          <ScaleField label={PROFILE_COPY.insulationLevel} value={toChoice(property.insulationLevel)} {...HOME_PROFILE_CHOICES.insulationLevel} onChange={choice => option('insulationLevel')(fromChoice(choice))} />
        )}
        {id === 'windows' && slimPair(HOME_MATERIAL_LABELS.windows, HOME_PROFILE_CHOICES.windowsType, property.windowsType, option('windowsType'))}
        {id === 'exterior-paint' && (
          <>
            {slimPair(HOME_MATERIAL_LABELS['exterior-paint'], HOME_PROFILE_CHOICES.exteriorPaint, materials.exteriorPaint, option('exteriorPaint'))}
            <PaintWearFields />
          </>
        )}
        {id === 'ducts' && slimPair(HOME_MATERIAL_LABELS.ducts, EXISTING_DUCTS, materials.ducts, option('ducts'))}
        {id === 'crawl-insulation' && slimPair(HOME_MATERIAL_LABELS['crawl-insulation'], HOME_PROFILE_CHOICES.crawlInsulation, materials.crawlInsulation, option('crawlInsulation'))}
        {id === 'heating-cooling' && (
          <>
            <TrayField
              id="hvac-type"
              label={PROFILE_COPY.hvacType}
              value={toChoice(property.hvacType)}
              {...HOME_PROFILE_CHOICES.hvacType}
              glyph={choice => choice === UNKNOWN_CHOICE ? null : <HvacGlyph type={choice} />}
              onChange={choice => setProperty({ hvacType: fromChoice(choice) })}
            />
            {(property.hvacType ?? 'central') === 'central' && (
              <TrayField
                id="hvac-components"
                label={PROFILE_COPY.hvacComponents}
                value={toChoice(property.hvacComponents)}
                {...HOME_PROFILE_CHOICES.hvacComponents}
                glyph={choice => choice === UNKNOWN_CHOICE ? null : <HvacGlyph type={choice} />}
                onChange={choice => setProperty({ hvacComponents: fromChoice(choice) })}
              />
            )}
            {hasAc && slimPair(HOME_MATERIALS_COPY.acSize, HOME_PROFILE_CHOICES.acTons, materials.acTons, acTons => setHomeMaterial({ kind: 'fact', patch: { acTons } }))}
          </>
        )}
        {(materials.wear[id] !== undefined || recordedOption || (id === 'exterior-paint' && Object.keys(materials.paintWear).length > 0)) && (
          <button
            type="button"
            onClick={() => setHomeMaterial({ kind: 'era-guess', id })}
            className="min-h-9 w-fit cursor-pointer rounded-sm text-xs font-bold text-muted-foreground underline decoration-dotted underline-offset-3 outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            {HOME_MATERIALS_COPY.backToEraGuess}
          </button>
        )}
      </div>
    </TrayGroup>
  )
}
