import type { REPAIRS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import type { TradeSlug } from '@/shared/modules/construction/core/constants/trade-slugs'

export const REPAIRS_ROW_LABELS = {
  'roof-and-gutters': { label: 'roof', fact: 'roofType' },
  'windows-and-doors': { label: 'windows', fact: 'windowsType' },
  'exterior-paint-stucco-and-siding': { label: 'paint', fact: null },
  'hvac': { label: 'hvac', fact: 'hvacType' },
} as const satisfies Partial<Record<TradeSlug, { label: keyof typeof REPAIRS_COPY.rows, fact: 'roofType' | 'windowsType' | 'hvacType' | null }>>
