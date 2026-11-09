'use client'

import { matchQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { ROOTS } from '@/shared/config/roots'
import { useTRPC } from '@/trpc/helpers'

export function useSignedOutRedirect() {
  const queryClient = useQueryClient()
  const trpc = useTRPC()

  useEffect(() => {
    const analyticsFilter = { queryKey: trpc.analyticsRouter.pathKey() }
    return queryClient.getQueryCache().subscribe((event) => {
      if (event.type !== 'updated' || event.query.state.status !== 'error') {
        return
      }
      // Only these two codes mean signed out; a network failure or a server error never sends the TV away.
      const code = (event.query.state.error as { data?: { code?: string } } | null)?.data?.code
      if (code === 'UNAUTHORIZED' || (code === 'FORBIDDEN' && matchQuery(analyticsFilter, event.query))) {
        window.location.replace(ROOTS.officeTv.root())
      }
    })
  }, [queryClient, trpc])
}
