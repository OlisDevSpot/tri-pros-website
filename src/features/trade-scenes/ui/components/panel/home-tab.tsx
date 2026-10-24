'use client'

import type { PanelTabsState } from '@/features/trade-scenes/types'

import { MaterialsSection } from '@/features/trade-scenes/ui/components/panel/materials-section'
import { StructureSection } from '@/features/trade-scenes/ui/components/panel/structure-section'

interface HomeTabProps {
  subTab: PanelTabsState['lastSubTab']['home']
}

export function HomeTab({ subTab }: HomeTabProps) {
  return subTab === 'structure' ? <StructureSection /> : <MaterialsSection />
}
