'use client'

import type { ComponentProps, ReactNode } from 'react'

import type { MeetingOutcome } from '@/shared/constants/enums'
import type { Meeting } from '@/shared/db/schema/meetings'
import type { Proposal } from '@/shared/db/schema/proposals'
import type { VisitMeter as VisitMeterData } from '@/shared/modules/meetings/conversations/types'
import type { SowTradeScope } from '@/shared/modules/proposals/core/types'

import { formatDistanceToNow } from 'date-fns'
import { CalendarIcon, FileTextIcon } from 'lucide-react'
import React, { createContext, useCallback, useMemo } from 'react'

import { AddressAction } from '@/shared/components/contact-actions/ui/address-action'
import { PhoneAction } from '@/shared/components/contact-actions/ui/phone-action'
import { StatusDropdownCell } from '@/shared/components/data-view/table/ui/status-dropdown-cell'
import { DateTimePicker } from '@/shared/components/date-time-picker'
import { isClickAction } from '@/shared/components/entities/entity-actions/types'
import { EntityActionMenu } from '@/shared/components/entities/entity-actions/ui/entity-action-menu'
import { EntityList } from '@/shared/components/entities/entity-list/ui/entity-list'
import { HybridPopoverTooltip } from '@/shared/components/hybridPopoverTooltip'
import { Badge } from '@/shared/components/ui/badge'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/components/ui/tooltip'
import { selectableMeetingOutcomes } from '@/shared/constants/enums'
import { useAbility } from '@/shared/domains/permissions/client'
import { MeetingOutcomeBadge } from '@/shared/entities/meetings/components/meeting-outcome-badge'
import { MEETING_ACTIONS } from '@/shared/entities/meetings/constants/actions'
import {
  MEETING_LIST_STATUS_COLORS,
  MEETING_OUTCOME_DOT_COLORS,
  MEETING_OUTCOME_LABELS,
} from '@/shared/entities/meetings/constants/status-colors'
import { UserOverviewCard } from '@/shared/entities/users/components/overview-card'
import { formatBusinessTime } from '@/shared/lib/business-time'
import { formatMeetingShortStamp } from '@/shared/lib/formatters'
import { cn } from '@/shared/lib/utils'
import { VisitMeter } from '@/shared/modules/meetings/conversations/components/visit-meter'
import { openVisitSheet } from '@/shared/modules/meetings/conversations/lib/open-visit-sheet'
import { meterAriaLabel } from '@/shared/modules/meetings/conversations/lib/visit-meter-copy'
import { useMeetingActionsHost } from '@/shared/modules/meetings/core/components/meeting-actions-host'
import { ProposalOverviewCard } from '@/shared/modules/proposals/core/components/overview-card'

// ── Types ──────────────────────────────────────────────────────────────────────

export type MeetingOverviewCardProposal
  = Pick<Proposal, 'id' | 'status' | 'token' | 'createdAt'>
    & {
      label?: Proposal['label']
      trade?: string | null
      value?: number | null
      viewCount?: number
      sowSummary?: SowTradeScope[]
    }

export type MeetingOverviewCardData
  = Pick<Meeting, 'id' | 'customerId'>
    & Partial<Pick<Meeting, 'scheduledFor' | 'confirmedAt' | 'createdAt' | 'meetingType' | 'meetingOutcome' | 'ownerId'>>
    & {
      ownerName?: string | null
      ownerImage?: string | null
      customerName?: string | null
      customerPhone?: string | null
      /** True when the customer has sent ≥ 1 proposal. Lets the Phone slot show a lock tooltip when phone is null for a gated (non-super-admin) viewer. */
      customerHasSentProposal?: boolean | null
      customerAddress?: string | null
      customerCity?: string | null
      customerState?: string | null
      customerZip?: string | null
      proposals?: MeetingOverviewCardProposal[]
      /** Null or absent where no meter applies (project meetings, decided or past visits, viewers without visit messages, lists that do not load it). */
      visitMeter?: VisitMeterData | null
    }

export type MeetingFieldConfig
  = | { field: 'outcome', variant?: 'badge' | 'dot' | 'editable' }
    | { field: 'scheduledDate', format?: 'full' | 'date-only' | 'time-only' | 'relative' | 'short-stamp', onChange?: (date: Date) => void }
    | { field: 'type' }
    | { field: 'proposalCount' }

// ── Context ────────────────────────────────────────────────────────────────────

interface MeetingOverviewCardContextValue {
  meeting: MeetingOverviewCardData
  actions: ReturnType<typeof useMeetingActionsHost>['actions']
  /** Shared with the ⋯ menu's "Set Outcome" — same reason-dialog flow. */
  changeOutcome: ReturnType<typeof useMeetingActionsHost>['changeOutcome']
}

const MeetingOverviewCardContext = createContext<MeetingOverviewCardContextValue | null>(null)

function useMeetingOverviewCard() {
  const ctx = React.use(MeetingOverviewCardContext)
  if (!ctx) {
    throw new Error('MeetingOverviewCard sub-components must be used within <MeetingOverviewCard>')
  }
  return ctx
}

// ── Root ───────────────────────────────────────────────────────────────────────

// The root owns the click, so a caller can't replace it; other div attributes (`data-press`, aria) pass through.
interface MeetingOverviewCardProps extends Omit<ComponentProps<'div'>, 'onClick'> {
  meeting: MeetingOverviewCardData
  children: ReactNode
}

function MeetingOverviewCardRoot({ meeting, children, ...props }: MeetingOverviewCardProps) {
  const { actions, changeOutcome } = useMeetingActionsHost('MeetingOverviewCard')

  const value = useMemo<MeetingOverviewCardContextValue>(
    () => ({ meeting, actions, changeOutcome }),
    [meeting, actions, changeOutcome],
  )

  const handleClick = useCallback((e: React.MouseEvent) => {
    // Prevent bubbling when nested inside a parent kanban/list card that has
    // its own click handler (e.g. customer-kanban-card opens the customer
    // profile modal). The meeting card owns its own "View Meeting" click.
    e.stopPropagation()

    // Reject clicks that originate inside a portaled descendant (Radix Dialog,
    // Popover, etc.). React synthetic events bubble through the React tree
    // regardless of DOM placement, so a click inside a popover rendered as a
    // child of this card would otherwise bubble here and open the profile on
    // every participant add/remove. The DOM `contains` check is the source of
    // truth: portaled content lives elsewhere in the DOM, so it fails this check.
    const target = e.target as Node | null
    if (target && !e.currentTarget.contains(target)) {
      return
    }

    // The click is the View action, so a view that overrides View changes the click with it.
    const view = actions.find(config => config.action.id === MEETING_ACTIONS.view.id)
    if (view && isClickAction(view)) {
      view.onAction(meeting)
    }
  }, [actions, meeting])

  return (
    <MeetingOverviewCardContext value={value}>
      <div {...props} onClick={handleClick}>
        {children}
      </div>
    </MeetingOverviewCardContext>
  )
}

// ── Layout sub-components ──────────────────────────────────────────────────────

function Header({ className, children }: { className?: string, children: ReactNode }) {
  return (
    <div className={cn('flex items-center gap-2', className)}>
      {children}
    </div>
  )
}

function Body({ className, children }: { className?: string, children: ReactNode }) {
  return (
    <div className={className}>
      {children}
    </div>
  )
}

// ── Data display sub-components ────────────────────────────────────────────────

function Owner({
  size = 'sm',
  showName = false,
  className,
}: {
  size?: 'xs' | 'sm' | 'md'
  showName?: boolean
  className?: string
}) {
  const { meeting } = useMeetingOverviewCard()
  if (!meeting.ownerName || !meeting.ownerId) {
    return null
  }

  const user = {
    id: meeting.ownerId,
    name: meeting.ownerName,
    image: meeting.ownerImage ?? null,
  }

  const avatarNode = (
    <UserOverviewCard user={user} meta={{ role: 'owner' }} className="inline-flex">
      <UserOverviewCard.Avatar size={size} />
    </UserOverviewCard>
  )

  if (showName) {
    return (
      <div className={cn('flex items-center gap-1.5 min-w-0', className)}>
        <HybridPopoverTooltip content={meeting.ownerName}>
          <div className="shrink-0 cursor-pointer" onClick={e => e.stopPropagation()}>
            {avatarNode}
          </div>
        </HybridPopoverTooltip>
        <span className="text-xs text-muted-foreground truncate">{meeting.ownerName}</span>
      </div>
    )
  }

  return (
    <HybridPopoverTooltip content={meeting.ownerName}>
      <div className={cn('shrink-0 cursor-pointer', className)} onClick={e => e.stopPropagation()}>
        {avatarNode}
      </div>
    </HybridPopoverTooltip>
  )
}

function CustomerName({ className }: { className?: string }) {
  const { meeting } = useMeetingOverviewCard()
  if (!meeting.customerName) {
    return null
  }
  return (
    <span className={cn('text-sm', className)}>
      {meeting.customerName}
    </span>
  )
}

function CreatedAt({ className }: { className?: string }) {
  const { meeting } = useMeetingOverviewCard()
  if (!meeting.createdAt) {
    return null
  }
  return (
    <span className={cn('text-xs text-muted-foreground shrink-0', className)} suppressHydrationWarning>
      {formatDistanceToNow(new Date(meeting.createdAt), { addSuffix: true })}
    </span>
  )
}

function Phone({ className }: { className?: string }) {
  const { meeting } = useMeetingOverviewCard()
  // Null phone renders nothing — gated agents get no UI hint that a phone
  // might exist behind a lock.
  if (!meeting.customerPhone) {
    return null
  }
  return (
    <div className={cn('min-w-0 text-muted-foreground', className)} onClick={e => e.stopPropagation()}>
      <PhoneAction phone={meeting.customerPhone} className="text-xs" />
    </div>
  )
}

function Address({ children, className }: { children?: ReactNode, className?: string }) {
  const { meeting } = useMeetingOverviewCard()

  const addressLine1 = meeting.customerAddress ?? ''
  const addressLine2 = [meeting.customerCity, meeting.customerState, meeting.customerZip]
    .filter(Boolean)
    .join(', ')
  const fullAddress = [addressLine1, addressLine2].filter(Boolean).join(', ')

  if (!fullAddress) {
    return null
  }

  return (
    <div className={cn('min-w-0 text-muted-foreground', className)} onClick={e => e.stopPropagation()}>
      <AddressAction address={fullAddress} className="text-xs">
        {children}
      </AddressAction>
    </div>
  )
}

// ── Fields sub-component ───────────────────────────────────────────────────────

function OutcomeField({ variant = 'badge' }: { variant?: 'badge' | 'dot' | 'editable' }) {
  const { meeting, changeOutcome } = useMeetingOverviewCard()
  const outcome = meeting.meetingOutcome ?? 'not_set'

  if (variant === 'dot') {
    return (
      <span
        className={cn(
          'h-2 w-2 shrink-0 rounded-full',
          MEETING_OUTCOME_DOT_COLORS[outcome],
        )}
      />
    )
  }

  // Inline-editable badge: clicking opens the same outcome picker (and reason
  // dialog) as the ⋯ menu's "Set Outcome". stopPropagation keeps the card's
  // profile-modal click from firing, exactly like ScheduledDateField.
  if (variant === 'editable') {
    return (
      <div onClick={e => e.stopPropagation()}>
        <StatusDropdownCell<MeetingOutcome>
          currentStatus={outcome}
          statuses={selectableMeetingOutcomes}
          colorMap={MEETING_LIST_STATUS_COLORS}
          onChange={value => void changeOutcome(meeting.id, value)}
          formatLabel={value => MEETING_OUTCOME_LABELS[value] ?? value.replace(/_/g, ' ')}
          triggerClassName="gap-1 px-1.5 py-0.5 text-xs font-normal"
          triggerAriaLabel="Change meeting outcome"
          showCaret
          optionStyle="dot"
          dotColorMap={MEETING_OUTCOME_DOT_COLORS}
        />
      </div>
    )
  }

  return <MeetingOutcomeBadge outcome={outcome} />
}

function ScheduledDateField({
  format: dateFormat = 'short-stamp',
  onChange,
}: {
  format?: 'full' | 'date-only' | 'time-only' | 'relative' | 'short-stamp'
  onChange?: (date: Date) => void
}) {
  const { meeting } = useMeetingOverviewCard()
  if (!meeting.scheduledFor) {
    return null
  }

  const date = new Date(meeting.scheduledFor)
  let display: string
  switch (dateFormat) {
    case 'full':
      display = `${formatBusinessTime(date, { month: 'short', day: 'numeric', year: 'numeric' })} · ${formatBusinessTime(date, { hour: 'numeric', minute: '2-digit' })}`
      break
    case 'date-only':
      display = formatBusinessTime(date, { month: 'short', day: 'numeric', year: 'numeric' })
      break
    case 'time-only':
      display = formatBusinessTime(date, { hour: 'numeric', minute: '2-digit' })
      break
    case 'relative':
      display = formatDistanceToNow(date, { addSuffix: true })
      break
    case 'short-stamp':
      display = formatMeetingShortStamp(date)
      break
  }

  if (!display) {
    return null
  }

  if (onChange) {
    return (
      <div onClick={e => e.stopPropagation()}>
        <DateTimePicker
          value={date}
          onChange={(d) => {
            if (d) {
              onChange(d)
            }
          }}
          className="h-auto p-0 text-xs"
        >
          <Badge variant="secondary" className="gap-1 px-1.5 py-0.5 text-xs font-normal hover:bg-secondary-hover cursor-pointer">
            <CalendarIcon className="h-3 w-3 shrink-0" />
            <span suppressHydrationWarning={dateFormat === 'relative'}>{display}</span>
          </Badge>
        </DateTimePicker>
      </div>
    )
  }

  return (
    <span className="text-xs text-muted-foreground shrink-0" suppressHydrationWarning={dateFormat === 'relative'}>
      {display}
    </span>
  )
}

function TypeField() {
  const { meeting } = useMeetingOverviewCard()
  if (!meeting.meetingType) {
    return null
  }
  return (
    <Badge variant="secondary" className="text-xs font-medium">
      {meeting.meetingType}
    </Badge>
  )
}

function ProposalCountField() {
  const { meeting } = useMeetingOverviewCard()
  const ability = useAbility()
  const count = meeting.proposals?.length ?? 0
  if (count === 0 || ability.cannot('read', 'Proposal')) {
    return null
  }
  return (
    <span className="flex items-center gap-0.5 text-xs text-muted-foreground shrink-0">
      <FileTextIcon className="size-3" />
      {count}
    </span>
  )
}

function Fields({ fields, className }: { fields: MeetingFieldConfig[], className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center gap-1.5 min-w-0 flex-1', className)}>
      {fields.map((config) => {
        switch (config.field) {
          case 'outcome':
            return <OutcomeField key={config.field} variant={config.variant} />
          case 'scheduledDate':
            return <ScheduledDateField key={config.field} format={config.format} onChange={config.onChange} />
          case 'type':
            return <TypeField key={config.field} />
          case 'proposalCount':
            return <ProposalCountField key={config.field} />
          default:
            return null
        }
      })}
    </div>
  )
}

// ── Trades sub-component ───────────────────────────────────────────────────────

// The trades are read off the proposals, so they follow the proposals' rule.
function Trades({ max, className }: { max?: number, className?: string }) {
  const { meeting } = useMeetingOverviewCard()
  const ability = useAbility()

  const allTrades = useMemo(() => {
    const tradeSet = new Set<string>()
    meeting.proposals?.forEach((p) => {
      p.sowSummary?.forEach((s) => {
        tradeSet.add(s.trade)
      })
    })
    return Array.from(tradeSet)
  }, [meeting.proposals])

  if (allTrades.length === 0 || ability.cannot('read', 'Proposal')) {
    return null
  }

  const visible = max ? allTrades.slice(0, max) : allTrades
  const remaining = max ? allTrades.length - max : 0

  return (
    <div className={cn('flex flex-wrap gap-1', className)}>
      {visible.map(trade => (
        <Badge key={trade} variant="outline" className="text-xs font-normal">
          {trade}
        </Badge>
      ))}
      {remaining > 0 && (
        <Badge variant="outline" className="text-xs font-normal text-muted-foreground">
          {`+${remaining}`}
        </Badge>
      )}
    </div>
  )
}

// ── Proposals sub-component ────────────────────────────────────────────────────

/**
 * Proposals for this meeting.
 *
 * Two rendering modes — chosen by `showHeader`:
 * - `showHeader=true` (default) — renders an `EntityList` with card chrome,
 *   count, header action, and empty state. Use inside meeting detail views
 *   where Proposals sits alongside Participants as a peer card.
 * - `showHeader=false` — bare list of rows, no header, no card wrapper. Use
 *   inside compact containers like kanban cards where the proposals are just
 *   extra lines under a meeting summary.
 */
function Proposals({
  renderProposal,
  showHeader = true,
  className,
  emptyStateAction,
  entityListVariant = 'card',
}: {
  renderProposal?: (proposal: MeetingOverviewCardProposal) => ReactNode
  showHeader?: boolean
  className?: string
  /** Call-to-action shown when `proposals.length === 0` in card mode. */
  emptyStateAction?: ReactNode
  /** Chrome strategy passed to `EntityList`. See `EntityList.variant`. */
  entityListVariant?: 'card' | 'flush'
}) {
  const { meeting } = useMeetingOverviewCard()
  const ability = useAbility()
  const proposals = meeting.proposals ?? []

  // Left out, not shown empty: "No proposals yet" would be false to a viewer who cannot read them.
  if (ability.cannot('read', 'Proposal')) {
    return null
  }

  if (showHeader) {
    return (
      <EntityList
        title="Proposals"
        icon={FileTextIcon}
        items={proposals}
        getItemKey={p => p.id}
        renderItem={p => renderProposal ? renderProposal(p) : <DefaultProposalRow proposal={p} />}
        variant={entityListVariant}
        emptyState={{
          message: 'No proposals yet.',
          action: emptyStateAction,
        }}
        className={className}
      />
    )
  }

  if (proposals.length === 0) {
    return null
  }

  return (
    <div className={cn('space-y-0.5', className)}>
      {proposals.map(p => (
        <React.Fragment key={p.id}>
          {renderProposal ? renderProposal(p) : <DefaultProposalRow proposal={p} />}
        </React.Fragment>
      ))}
    </div>
  )
}

function DefaultProposalRow({ proposal }: { proposal: MeetingOverviewCardProposal }) {
  return (
    <ProposalOverviewCard
      proposal={proposal}
      className="flex items-center gap-2 text-xs py-0.5"
    >
      <ProposalOverviewCard.StatusIcon size="sm" />
      <ProposalOverviewCard.Label />
      <ProposalOverviewCard.StatusBadge className="ml-auto text-xs" />
    </ProposalOverviewCard>
  )
}

// ── Actions sub-component ──────────────────────────────────────────────────────

function Actions({
  mode = 'compact',
  hide,
  className,
}: {
  mode?: 'compact' | 'bar' | 'toolbar'
  /** Action ids this surface leaves out. */
  hide?: readonly string[]
  className?: string
}) {
  const { meeting, actions } = useMeetingOverviewCard()
  const shown = useMemo(() => (hide ? actions.filter(config => !hide.includes(config.action.id)) : actions), [actions, hide])
  return (
    <EntityActionMenu
      entity={meeting}
      actions={shown}
      mode={mode}
      className={className}
    />
  )
}

// ── ContextMenu sub-component ──────────────────────────────────────────────────
// Wraps children with a right-click context menu using the same actions from context.
// Implementation deferred — renders children passthrough for now.

function ContextMenuWrapper({ children }: { children: ReactNode }) {
  return <>{children}</>
}

// Its click opens the visit sheet and never the card's own View.
function VisitMeterPart({ variant = 'line', className }: { variant?: 'line' | 'strips', className?: string }) {
  const { meeting } = useMeetingOverviewCard()
  const ability = useAbility()
  if (!meeting.visitMeter || !ability.can('read', 'VisitMessages')) {
    return null
  }
  const label = meterAriaLabel(meeting.visitMeter)
  const button = (
    <button
      type="button"
      aria-label={`Visit messages. ${label}`}
      className={cn('flex w-full min-w-0 cursor-pointer items-center rounded-sm text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50', className)}
      // dnd-kit's keyboard sensor on the card root starts a drag on Space and Enter; the button's own activation still runs.
      onKeyDown={event => event.stopPropagation()}
      onClick={(event) => {
        event.stopPropagation()
        openVisitSheet(meeting.id)
      }}
    >
      <VisitMeter meter={meeting.visitMeter} variant={variant} className="w-full" />
    </button>
  )
  if (variant === 'line') {
    return button
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  )
}

// ── Compound export ────────────────────────────────────────────────────────────

export const MeetingOverviewCard = Object.assign(MeetingOverviewCardRoot, {
  Header,
  Body,
  Owner,
  CustomerName,
  CreatedAt,
  Phone,
  Address,
  Fields,
  Trades,
  Proposals,
  Actions,
  VisitMeter: VisitMeterPart,
  ContextMenu: ContextMenuWrapper,
})
