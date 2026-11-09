'use client'

import { WalletIcon } from 'lucide-react'

import { REPORT_TAB_KEYS, TAB_LABELS } from '@/features/analytics/constants/tabs'
import { TabsList, TabsTrigger } from '@/shared/components/ui/tabs'
import { Can } from '@/shared/domains/permissions/ui/can'

interface Props {
  spendMissing: boolean
}

/** Report tabs read the numbers; Spend, set apart at the end, is where they are entered. */
export function AnalyticsTabsList({ spendMissing }: Props) {
  return (
    <div className="-mx-3 overflow-x-auto overflow-y-hidden px-3 [scrollbar-width:none] md:mx-0 md:px-0">
      <TabsList variant="underline" className="min-w-max">
        {REPORT_TAB_KEYS.map(t => (
          <TabsTrigger key={t} value={t} className="min-h-11 md:min-h-10">{TAB_LABELS[t]}</TabsTrigger>
        ))}
        <Can permission={['manage', 'all']}>
          <TabsTrigger value="projects" className="min-h-11 md:min-h-10">{TAB_LABELS.projects}</TabsTrigger>
          <span aria-hidden="true" className="mx-3 h-5 w-px self-center bg-border md:ml-auto" />
          <TabsTrigger value="spend" className="min-h-11 gap-1.5 md:min-h-10">
            <WalletIcon className="size-4" aria-hidden="true" />
            {TAB_LABELS.spend}
            {spendMissing && <span role="img" aria-label="Spend missing for some months" className="size-2 rounded-full bg-warning" />}
          </TabsTrigger>
        </Can>
      </TabsList>
    </div>
  )
}
