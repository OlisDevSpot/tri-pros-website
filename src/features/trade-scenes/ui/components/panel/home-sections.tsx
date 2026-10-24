'use client'

import { MaterialsSection } from '@/features/trade-scenes/ui/components/panel/materials-section'
import { StructureSection } from '@/features/trade-scenes/ui/components/panel/structure-section'

interface HomeSectionsProps {
  subTab: 'structure' | 'materials'
}

export function HomeSections({ subTab }: HomeSectionsProps) {
  return subTab === 'structure' ? <StructureSection /> : <MaterialsSection />
}
