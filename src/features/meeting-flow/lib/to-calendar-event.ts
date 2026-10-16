import type { inferRouterOutputs } from '@trpc/server'

import type { ScheduleMeetingEvent } from '@/features/schedule-management/types'
import type { AppRouter } from '@/trpc/routers/app'

type MeetingRow = inferRouterOutputs<AppRouter>['meetingsRouter']['reads']['list']['rows'][number]

export function toCalendarEvent(meeting: MeetingRow): ScheduleMeetingEvent {
  return {
    kind: 'meeting',
    id: meeting.id,
    meetingId: meeting.id,
    startAt: meeting.scheduledFor,
    title: meeting.customerName ?? 'Unknown',
    meetingType: meeting.meetingType,
    meetingOutcome: meeting.meetingOutcome,
    confirmedAt: meeting.confirmedAt,
    customerId: meeting.customerId,
    ownerId: meeting.ownerId,
    ownerName: meeting.ownerName,
    ownerImage: meeting.ownerImage,
    participants: meeting.participants,
    customerName: meeting.customerName,
    customerPhone: meeting.customerPhone,
    customerHasSentProposal: meeting.customerHasSentProposal,
    customerAddress: meeting.customerAddress,
    customerCity: meeting.customerCity,
    customerState: meeting.customerState,
    customerZip: meeting.customerZip,
    createdAt: meeting.createdAt,
    visitMeter: meeting.visitMeter,
  }
}
