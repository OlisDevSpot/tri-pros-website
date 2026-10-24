import type { QueryClient } from '@tanstack/react-query'

import { isVisitMutation } from '@/shared/modules/meetings/conversations/lib/is-visit-mutation'

const VISIT_SHEET_POLL_MS = 5000

export function isVisitRefusal(error: { data?: { code?: string } | null } | null | undefined) {
  return error?.data?.code === 'PRECONDITION_FAILED'
}

/** Stops on a refusal (a refused visit stays refused; a transient error keeps polling so the sheet recovers) and while a visit write is in flight, because a tick between an optimistic write and its commit would refetch the old state and bring the row back. */
export function visitSheetRefetchInterval(queryClient: QueryClient) {
  return (query: { state: { error: { data?: { code?: string } | null } | null } }) => {
    if (isVisitRefusal(query.state.error) || queryClient.isMutating({ predicate: isVisitMutation }) > 0) {
      return false
    }
    return VISIT_SHEET_POLL_MS
  }
}
