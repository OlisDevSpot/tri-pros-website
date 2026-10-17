import type { QueryClient } from '@tanstack/react-query'

import { isVisitMutation } from '@/shared/modules/meetings/conversations/lib/is-visit-mutation'

const VISIT_SHEET_POLL_MS = 5000

/** Stops on error (a refused visit stays refused) and while a visit write is in flight, because a tick between an optimistic write and its commit would refetch the old state and bring the row back. */
export function visitSheetRefetchInterval(queryClient: QueryClient) {
  return (query: { state: { status: string } }) => {
    if (query.state.status === 'error' || queryClient.isMutating({ predicate: isVisitMutation }) > 0) {
      return false
    }
    return VISIT_SHEET_POLL_MS
  }
}
