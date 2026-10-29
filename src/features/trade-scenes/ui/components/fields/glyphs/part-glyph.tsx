import { FIELD_GLYPH_STROKE, FIELD_GLYPHS } from '@/features/trade-scenes/constants/field-glyphs'

interface PartGlyphProps {
  part: string
}

const HEATING_PARTS: ReadonlySet<string> = new Set(['air-handler', 'package-unit'])

export function PartGlyph({ part }: PartGlyphProps) {
  const paths: readonly string[] = HEATING_PARTS.has(part) ? FIELD_GLYPHS.hvac.central : (FIELD_GLYPHS.part as Record<string, readonly string[]>)[part] ?? []
  return (
    <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={FIELD_GLYPH_STROKE} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {paths.map(path => <path key={path} d={path} />)}
    </svg>
  )
}
