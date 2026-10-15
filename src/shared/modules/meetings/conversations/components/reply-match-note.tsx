import type { VisitReplyMatch } from '@/shared/modules/meetings/conversations/constants/visit-steps'

import { CheckIcon, InfoIcon } from 'lucide-react'

import { Marker, MarkerContent, MarkerIcon } from '@/shared/components/ui/marker'
import { VISIT_REPLY_MATCH_COPY } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'

interface ReplyMatchNoteProps {
  match: VisitReplyMatch
}

export function ReplyMatchNote({ match }: ReplyMatchNoteProps) {
  return (
    <Marker className="text-xs">
      <MarkerIcon>{match === 'matched' ? <CheckIcon /> : <InfoIcon />}</MarkerIcon>
      <MarkerContent>{VISIT_REPLY_MATCH_COPY[match]}</MarkerContent>
    </Marker>
  )
}
