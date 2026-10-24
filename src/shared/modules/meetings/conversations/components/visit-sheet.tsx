'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'

import { ResponsiveSheet } from '@/shared/components/dialogs/sheets/responsive-sheet'
import { useModalLayer } from '@/shared/hooks/use-modal-layer'
import { formatBusinessClock, formatBusinessDay } from '@/shared/lib/business-time'
import { VisitSheetBody } from '@/shared/modules/meetings/conversations/components/visit-sheet-body'
import { VisitSheetSkeleton } from '@/shared/modules/meetings/conversations/components/visit-sheet-skeleton'
import { VISIT_SHEET_UNAVAILABLE_COPY } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { isVisitRefusal, visitSheetRefetchInterval } from '@/shared/modules/meetings/conversations/lib/visit-sheet-refetch-interval'
import { useTRPC } from '@/trpc/helpers'

interface VisitSheetProps {
  meetingId: string
}

export function VisitSheet({ meetingId }: VisitSheetProps) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { isOpen, close } = useModalLayer()
  const sheet = useQuery(trpc.meetingsRouter.conversations.forMeeting.queryOptions(
    { meetingId },
    {
      // The layer stays mounted through its exit, so the key stays put and only the fetching stops.
      enabled: isOpen,
      refetchInterval: visitSheetRefetchInterval(queryClient),
    },
  ))
  const data = sheet.data

  return (
    <ResponsiveSheet
      open={isOpen}
      onOpenChange={open => !open && close()}
      title={data?.customerName ?? 'Visit messages'}
      description={data ? `${formatBusinessDay(data.scheduledFor)} · ${formatBusinessClock(data.scheduledFor)}` : undefined}
      sheetClassName="sm:max-w-lg"
      drawerClassName="h-[92svh]"
      bodyClassName="flex flex-col overflow-hidden px-0 pb-0"
    >
      {isVisitRefusal(sheet.error)
        ? <p className="px-4 text-sm text-destructive-text">{VISIT_SHEET_UNAVAILABLE_COPY}</p>
        : data
          ? <VisitSheetBody key={data.meetingId} data={data} />
          : sheet.isError
            ? <p className="px-4 text-sm text-destructive-text">{`Couldn't load the visit texts. ${sheet.error.message}`}</p>
            : <VisitSheetSkeleton />}
    </ResponsiveSheet>
  )
}
