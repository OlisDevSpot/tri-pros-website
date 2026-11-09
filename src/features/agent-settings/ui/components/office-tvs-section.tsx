'use client'

import { useQuery } from '@tanstack/react-query'
import { useSearchParams } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'

import { OfficeTvRow } from '@/features/agent-settings/ui/components/office-tv-row'
import { PairOfficeTvForm } from '@/features/agent-settings/ui/components/pair-office-tv-form'
import { Button } from '@/shared/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/components/ui/card'
import { Separator } from '@/shared/components/ui/separator'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { useTRPC } from '@/trpc/helpers'

const PAIRING_POLL_MS = 3000
const PAIRING_POLL_WINDOW_MS = 30_000

export function OfficeTvsSection() {
  const trpc = useTRPC()
  const cardRef = useRef<HTMLDivElement>(null)
  const initialCode = useSearchParams().get('user_code') ?? ''
  const [pairedAt, setPairedAt] = useState<number | null>(null)

  useEffect(() => {
    if (initialCode) {
      cardRef.current?.scrollIntoView({ block: 'center' })
    }
  }, [initialCode])

  const { data: sessions, isLoading, isError, refetch } = useQuery({
    ...trpc.officeTvsRouter.list.queryOptions(),
    refetchInterval: (query) => {
      if (pairedAt === null || Date.now() - pairedAt > PAIRING_POLL_WINDOW_MS) {
        return false
      }
      const seen = query.state.data?.some(s => s.createdAt.getTime() > pairedAt)
      return seen ? false : PAIRING_POLL_MS
    },
  })

  return (
    <Card ref={cardRef}>
      <CardHeader>
        <CardTitle>Office TVs</CardTitle>
        <CardDescription>Pair a TV to show the analytics dashboard in the office.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <PairOfficeTvForm initialCode={initialCode} onPaired={setPairedAt} />
        <Separator />
        {isLoading
          ? (
              <div className="space-y-3" aria-busy="true">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            )
          : isError
            ? (
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm text-destructive-text">Couldn&apos;t load paired TVs.</p>
                  <Button variant="outline" size="sm" onClick={() => refetch()}>Retry</Button>
                </div>
              )
            : sessions && sessions.length > 0
              ? (
                  <ul className="divide-y divide-border/60">
                    {sessions.map(session => <OfficeTvRow key={session.id} session={session} />)}
                  </ul>
                )
              : <p className="text-sm text-muted-foreground">No TVs paired yet</p>}
      </CardContent>
    </Card>
  )
}
