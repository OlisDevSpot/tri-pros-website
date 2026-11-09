'use client'

import { useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { useEffect, useState } from 'react'

import { formatBusinessWeekdayTime } from '@/shared/lib/business-time'
import { cn } from '@/shared/lib/utils'

const STALE_AFTER_MS = 5 * 60_000

interface OfficeTvFreshnessBadgeProps {
  open: boolean
  nextOpening: Date
}

export function OfficeTvFreshnessBadge({ open, nextOpening }: OfficeTvFreshnessBadgeProps) {
  const queryClient = useQueryClient()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000)
    return () => clearInterval(timer)
  }, [])

  const updatedAt = queryClient
    .getQueryCache()
    .findAll({ type: 'active' })
    .reduce((newest, query) => Math.max(newest, query.state.dataUpdatedAt), 0)
  const stale = open && updatedAt > 0 && now - updatedAt > STALE_AFTER_MS

  return (
    <p
      className={cn(
        'fixed right-3 bottom-3 z-50 rounded-md border bg-card px-2.5 py-1 text-xs text-muted-foreground',
        stale && 'border-warning text-warning',
      )}
    >
      {open
        ? (updatedAt > 0 ? `Updated ${formatDistanceToNow(updatedAt, { addSuffix: true })}` : 'Updating')
        : `Paused until ${formatBusinessWeekdayTime(nextOpening)}`}
    </p>
  )
}
