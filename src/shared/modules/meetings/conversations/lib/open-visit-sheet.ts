import { openModal } from '@/shared/lib/open-modal'
import { VisitSheet } from '@/shared/modules/meetings/conversations/components/visit-sheet'

/** Pushes the sheet as a modal layer, so the profile it opens for Edit phone sits on top and closes back to it. */
export function openVisitSheet(meetingId: string) {
  openModal({ accessor: 'VisitSheet', Component: VisitSheet, props: { meetingId } })
}
