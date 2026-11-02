import type { FactsTab } from '@/features/trade-scenes/types'

export const FACTS_TABS = ['main', 'household', 'area', 'lot'] as const satisfies readonly FactsTab[]
