import type { PanelFigureSize } from '@/features/proposal-flow/lib/panel-figure-size'

export const PANEL_FIGURE_CLASS = {
  xl: 'text-4xl @min-[700px]/proposal:text-6xl',
  lg: 'text-3xl @min-[700px]/proposal:text-6xl',
  md: 'text-2xl @min-[700px]/proposal:text-5xl',
  sm: 'text-xl @min-[700px]/proposal:text-4xl',
} as const satisfies Record<PanelFigureSize, string>

export const PANEL_SUFFIX_CLASS = {
  xl: 'text-base @min-[700px]/proposal:text-2xl',
  lg: 'text-sm @min-[700px]/proposal:text-2xl',
  md: 'text-xs @min-[700px]/proposal:text-xl',
  sm: 'text-xs @min-[700px]/proposal:text-base',
} as const satisfies Record<PanelFigureSize, string>
