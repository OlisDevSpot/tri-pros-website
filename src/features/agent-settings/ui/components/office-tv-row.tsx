'use client'

import type { OfficeTvSession } from '@/shared/entities/users/dal/server/office-tv'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { formatDistanceToNow } from 'date-fns'
import { Loader2Icon, TvIcon } from 'lucide-react'
import { toast } from 'sonner'

import { describeTvUserAgent } from '@/features/agent-settings/lib/describe-tv-user-agent'
import { Button } from '@/shared/components/ui/button'
import { useConfirm } from '@/shared/hooks/use-confirm'
import { formatBusinessDayTime } from '@/shared/lib/business-time'
import { useTRPC } from '@/trpc/helpers'

interface OfficeTvRowProps {
  session: OfficeTvSession
}

export function OfficeTvRow({ session }: OfficeTvRowProps) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()

  const [UnpairConfirmDialog, confirmUnpair] = useConfirm({
    title: 'Unpair this TV?',
    message: 'It stops showing the dashboard and returns to the pairing screen.',
    confirmLabel: 'Unpair',
  })

  const unpair = useMutation(
    trpc.officeTvsRouter.unpair.mutationOptions({
      onSuccess: () => {
        toast.success('TV unpaired')
        queryClient.invalidateQueries({ queryKey: trpc.officeTvsRouter.list.queryKey() })
      },
      onError: (err) => {
        toast.error(`Failed to unpair: ${err.message}`)
      },
    }),
  )

  async function onUnpair() {
    if (await confirmUnpair()) {
      unpair.mutate({ sessionId: session.id })
    }
  }

  return (
    <li className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between">
      <UnpairConfirmDialog />
      <div className="flex min-w-0 items-start gap-3">
        <TvIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <div className="min-w-0 space-y-1">
          <p className="truncate text-sm font-medium">{describeTvUserAgent(session.userAgent)}</p>
          <dl className="flex flex-col gap-x-4 gap-y-0.5 text-xs text-muted-foreground sm:flex-row sm:flex-wrap">
            <div className="flex gap-1">
              <dt>Paired</dt>
              <dd>{formatBusinessDayTime(session.createdAt)}</dd>
            </div>
            <div className="flex gap-1">
              <dt>Last refreshed</dt>
              <dd>{formatDistanceToNow(session.updatedAt, { addSuffix: true })}</dd>
            </div>
            {session.ipAddress && (
              <div className="flex gap-1">
                <dt>IP</dt>
                <dd className="font-mono">{session.ipAddress}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>
      <Button
        variant="ghost"
        size="sm"
        className="self-start text-destructive-text hover:text-destructive-text sm:self-auto"
        onClick={onUnpair}
        disabled={unpair.isPending}
      >
        {unpair.isPending && <Loader2Icon className="size-3.5 animate-spin" />}
        Unpair
      </Button>
    </li>
  )
}
