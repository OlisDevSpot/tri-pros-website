import type { RoofType } from '@/shared/modules/construction/core/constants/enums'

import { FIELD_GLYPH_STROKE, FIELD_GLYPHS } from '@/features/trade-scenes/constants/field-glyphs'

interface RoofGlyphProps {
  type: RoofType
}

export function RoofGlyph({ type }: RoofGlyphProps) {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" fill="none" stroke="currentColor" strokeWidth={FIELD_GLYPH_STROKE} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {FIELD_GLYPHS.roof[type].map(path => <path key={path} d={path} />)}
    </svg>
  )
}
