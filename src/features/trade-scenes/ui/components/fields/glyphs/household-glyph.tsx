import type { HouseholdType } from '@/shared/constants/enums/customers'

import { FIELD_GLYPHS, HOUSEHOLD_FIGURE_HEIGHT, HOUSEHOLD_FIGURE_SLOT, HOUSEHOLD_FIGURES } from '@/features/trade-scenes/constants/field-glyphs'

interface HouseholdGlyphProps {
  type: HouseholdType
}

// As tall as the other glyphs, but as wide as its people: four figures squeezed into a square stop reading as people.
export function HouseholdGlyph({ type }: HouseholdGlyphProps) {
  const { adults, children } = HOUSEHOLD_FIGURES[type]
  const figures = [...Array.from({ length: adults }, () => FIELD_GLYPHS.figure.adult), ...Array.from({ length: children }, () => FIELD_GLYPHS.figure.child)]
  const width = figures.length * HOUSEHOLD_FIGURE_SLOT - 2
  return (
    <svg
      viewBox={`2 0 ${width} ${HOUSEHOLD_FIGURE_HEIGHT}`}
      // Inline, so a toggle's blanket icon size cannot square it.
      style={{ width: (width * 24) / HOUSEHOLD_FIGURE_HEIGHT, height: 24 }}
      className="shrink-0"
      fill="currentColor"
      aria-hidden
    >
      {figures.map((path, index) => (
        // eslint-disable-next-line react/no-array-index-key -- figures repeat; a slot's place is its identity
        <path key={index} d={path} transform={`translate(${index * HOUSEHOLD_FIGURE_SLOT} 0)`} />
      ))}
    </svg>
  )
}
