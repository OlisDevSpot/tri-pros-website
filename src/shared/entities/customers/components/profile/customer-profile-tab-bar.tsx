'use client'

import { TabsList } from '@/shared/components/ui/tabs'
import { useAbility } from '@/shared/domains/permissions/client'
import { PROFILE_TAB_BAR_COLUMNS } from '@/shared/entities/customers/constants/profile-modal'
import { cn } from '@/shared/lib/utils'
import { CustomerProfileNewButton } from './customer-profile-new-button'
import { CustomerProfileTabBarTrigger } from './customer-profile-tab-bar-trigger'

interface Props {
  counts: { meetings: number, projects: number }
  newSheetOpen: boolean
  onToggleNew: () => void
}

// Phone only. New is a plain button outside the tablist so it holds tabs only. The tablist spans the
// whole bar as a subgrid and leaves New's column empty: Overview · Conversation · New · Meetings · Projects.
export function CustomerProfileTabBar({ counts, newSheetOpen, onToggleNew }: Props) {
  // A tab the viewer cannot read has no cell, and the bar closes up rather than keep an empty slot.
  const ability = useAbility()
  const showsConversation = ability.can('read', 'VoipConversation')
  const showsProjects = ability.can('read', 'Project')
  return (
    <nav
      aria-label="Customer profile"
      className={cn(
        'relative z-30 grid shrink-0 gap-0.5 border-t border-border bg-card px-1.5 pt-1.5 pb-[calc(0.375rem+env(safe-area-inset-bottom))]',
        PROFILE_TAB_BAR_COLUMNS[(3 + Number(showsConversation) + Number(showsProjects)) as 3 | 4 | 5],
      )}
      data-profile-tab-bar
    >
      <CustomerProfileNewButton className={cn('row-start-1', showsConversation ? 'col-start-3' : 'col-start-2')} onToggle={onToggleNew} open={newSheetOpen} />
      <TabsList
        className="col-span-full col-start-1 row-start-1 grid grid-cols-subgrid"
        onClick={() => newSheetOpen && onToggleNew()}
        variant="bar"
      >
        {/* Radix onValueChange skips a tap on the already-active tab; this catches that case too
            so tapping any tab closes the New sheet. */}
        <CustomerProfileTabBarTrigger className="col-start-1" value="overview" />
        {showsConversation && <CustomerProfileTabBarTrigger className="col-start-2" value="conversation" />}
        <CustomerProfileTabBarTrigger className={showsConversation ? 'col-start-4' : 'col-start-3'} count={counts.meetings} value="meetings" />
        {showsProjects && <CustomerProfileTabBarTrigger className={showsConversation ? 'col-start-5' : 'col-start-4'} count={counts.projects} value="projects" />}
      </TabsList>
    </nav>
  )
}
