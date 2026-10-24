'use client'

import { HouseholdSection } from '@/features/trade-scenes/ui/components/panel/household-section'
import { RepairsSection } from '@/features/trade-scenes/ui/components/panel/repairs-section'

interface LivingTabProps {
  subTab: 'household' | 'repairs'
}

export function LivingTab({ subTab }: LivingTabProps) {
  return subTab === 'household' ? <HouseholdSection /> : <RepairsSection />
}
