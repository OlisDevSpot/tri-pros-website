import type { PartGlyphId } from '@/features/trade-scenes/constants/field-glyphs'

import { FIELD_GLYPH_STROKE, FIELD_GLYPHS } from '@/features/trade-scenes/constants/field-glyphs'

export type UpgradePartId = PartGlyphId | 'air-handler' | 'package-unit'

interface PartGlyphProps {
  part: UpgradePartId
}

export function PartGlyph({ part }: PartGlyphProps) {
  const paths: readonly string[] = part === 'air-handler' || part === 'package-unit' ? FIELD_GLYPHS.hvac.central : FIELD_GLYPHS.part[part]
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={FIELD_GLYPH_STROKE} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths.map(path => <path key={path} d={path} />)}
    </svg>
  )
}
