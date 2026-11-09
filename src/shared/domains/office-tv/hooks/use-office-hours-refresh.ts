'use client'

import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

// Refetches through the cache's existing defaults. Calling setDefaultOptions here would replace the app's
// query defaults (staleTime, retry, gcTime) for every query, not just this interval.
export function useOfficeHoursRefresh(open: boolean) {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!open) {
      return
    }
    const refresh = () => {
      void queryClient.refetchQueries({ type: 'active' })
    }
    refresh()
    const timer = setInterval(refresh, 60_000)
    return () => clearInterval(timer)
  }, [open, queryClient])
}
