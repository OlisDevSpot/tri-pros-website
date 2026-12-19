export type PanelFigureSize = 'xl' | 'lg' | 'md' | 'sm'

// A "/mo" suffix is set small, about a character and a half of the figure; the dash between two figures with its gaps is about two and a half.
const SUFFIX_UNITS = 1.5
const DASH_UNITS = 2.5

/**
 * The type size for the payment panel's figure row, picked from how many characters the row holds, so the row stays
 * on one line on a phone whatever the amounts are. `figures` are the formatted amounts, one or two of them.
 */
export function pickPanelFigureSize(figures: string[], hasSuffix: boolean): PanelFigureSize {
  const units = figures.reduce((sum, figure) => sum + figure.length + (hasSuffix ? SUFFIX_UNITS : 0), 0) + (figures.length - 1) * DASH_UNITS
  if (units <= 11) {
    return 'xl'
  }
  if (units <= 14) {
    return 'lg'
  }
  if (units <= 18) {
    return 'md'
  }
  return 'sm'
}
