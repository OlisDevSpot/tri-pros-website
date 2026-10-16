'use client'

import type { ScheduleMeetingEvent } from '@/features/schedule-management/types'
import type { MeetingType } from '@/shared/constants/enums'
import type { MeetingOverviewCardData } from '@/shared/entities/meetings/components/overview-card'

import { ChevronDownIcon, MapPinIcon } from 'lucide-react'
import { motion } from 'motion/react'
import { memo, useMemo } from 'react'

import { STATUS_ACCENT_COLORS } from '@/features/schedule-management/constants/schedule-calendar-config'
import { MeetingOverviewCard } from '@/shared/entities/meetings/components/overview-card'
import { ParticipantsSlot } from '@/shared/entities/meetings/components/participants-slot'
import { cn } from '@/shared/lib/utils'

interface MeetingCardProps {
  event: ScheduleMeetingEvent
  onUpdateScheduledFor: (meetingId: string, date: Date) => void
  isHighlighted?: boolean
  highlightRef?: React.RefCallback<HTMLDivElement>
}

function MeetingCardImpl({ event, onUpdateScheduledFor, isHighlighted, highlightRef }: MeetingCardProps) {
  const meetingData = useMemo<MeetingOverviewCardData>(() => ({
    id: event.meetingId,
    meetingOutcome: event.meetingOutcome,
    meetingType: event.meetingType as MeetingType,
    scheduledFor: event.startAt,
    confirmedAt: event.confirmedAt,
    customerId: event.customerId,
    ownerId: event.ownerId,
    createdAt: event.createdAt,
    ownerName: event.ownerName,
    ownerImage: event.ownerImage,
    customerName: event.customerName,
    customerPhone: event.customerPhone,
    customerHasSentProposal: event.customerHasSentProposal,
    customerAddress: event.customerAddress,
    customerCity: event.customerCity,
    customerState: event.customerState,
    customerZip: event.customerZip,
    visitMeter: event.visitMeter,
  }), [event])

  const cardContent = (
    <MeetingOverviewCard
      meeting={meetingData}
      data-press
      className={cn(
        'group relative flex h-full flex-col gap-1.5 overflow-hidden rounded-md border bg-card p-3 pl-3.5 text-xs cursor-pointer shadow-sm transition-[box-shadow,background-color] hover:shadow-md pressed:bg-row-press',
      )}
    >
      {/* Sentiment accent bar — solid left edge that signals the outcome and
          makes the card read as a categorized surface in both themes. */}
      <span
        aria-hidden
        className={cn('pointer-events-none absolute inset-y-0 left-0 w-1', STATUS_ACCENT_COLORS[event.meetingOutcome])}
      />

      {/* Row 1: Status dot + customer name + actions */}
      <MeetingOverviewCard.Header className="gap-2 min-w-0">
        <MeetingOverviewCard.Fields fields={[{ field: 'outcome', variant: 'dot' }]} className="flex-none" />
        <MeetingOverviewCard.CustomerName className="text-sm font-semibold truncate flex-1 min-w-0 leading-tight" />
        <MeetingOverviewCard.Actions
          mode="compact"
          className="shrink-0 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
        />
      </MeetingOverviewCard.Header>

      {/* Row 2: Editable scheduled-time + outcome badges (peer inline editors) */}
      <MeetingOverviewCard.Fields fields={[
        {
          field: 'scheduledDate',
          format: 'time-only',
          onChange: (date: Date) => onUpdateScheduledFor(event.meetingId, date),
        },
        { field: 'outcome', variant: 'editable' },
      ]}
      />
      <MeetingOverviewCard.VisitMeter variant="strips" />

      {/* Row 3: Participants — overlapping avatars with stable per-rep color +
          first names separated by `/`. Click opens a popover with full detail.
          Thumbnail is seeded from event.participants so this row doesn't fire
          a per-card getParticipants fetch at list render — the detail query
          runs lazily when the popover opens. */}
      <ParticipantsSlot
        meetingId={event.meetingId}
        variant="compact"
        initialParticipants={event.participants.map(p => ({
          id: p.id,
          name: p.name,
          image: p.image,
          role: p.role,
        }))}
      />

      {/* Row 4: Phone */}
      <MeetingOverviewCard.Phone />

      {/* Row 5: Address */}
      <MeetingOverviewCard.Address>
        <button
          type="button"
          className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors cursor-pointer min-w-0"
          onClick={e => e.stopPropagation()}
        >
          <MapPinIcon size={14} className="shrink-0" />
          <span className="min-w-0">
            {event.customerAddress && <span className="block truncate text-left">{event.customerAddress}</span>}
            {[event.customerCity, event.customerState, event.customerZip].filter(Boolean).join(', ') && (
              <span className="block truncate text-left text-xs opacity-70">
                {[event.customerCity, event.customerState, event.customerZip].filter(Boolean).join(', ')}
              </span>
            )}
          </span>
          <ChevronDownIcon size={12} className="shrink-0" />
        </button>
      </MeetingOverviewCard.Address>
    </MeetingOverviewCard>
  )

  if (isHighlighted) {
    return (
      <div ref={highlightRef} className="relative rounded-md">
        {/* Glow overlay — uses opacity for smooth decay */}
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-md outline-2 outline-primary -outline-offset-2 shadow-[0_0_14px_3px_color-mix(in_oklch,var(--primary)_45%,transparent)]"
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 5, ease: 'easeIn', delay: 4 }}
        />
        {cardContent}
      </div>
    )
  }

  return cardContent
}

// A week step re-renders the calendar; a card whose event and handlers are unchanged skips its render.
export const MeetingCard = memo(MeetingCardImpl)
