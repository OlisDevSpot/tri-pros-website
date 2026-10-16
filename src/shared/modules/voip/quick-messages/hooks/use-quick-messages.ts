'use client'

import type { QuickMessageSaveItem } from '@/shared/modules/voip/quick-messages/types'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useTRPC } from '@/trpc/helpers'

/** The team's quick messages. Each write rejects after its toast, so an editor can stay open. */
export function useQuickMessages() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const list = useQuery(trpc.voipRouter.quickMessages.list.queryOptions())
  const options = {
    onError: (error: { message: string }) => toast.error(error.message),
    // Returned so the mutation stays pending until the list has refetched: the next write reads a fresh baseUpdatedAt.
    onSettled: () => queryClient.invalidateQueries(trpc.voipRouter.quickMessages.list.pathFilter()),
  }
  const save = useMutation(trpc.voipRouter.quickMessages.save.mutationOptions(options))
  const reset = useMutation(trpc.voipRouter.quickMessages.reset.mutationOptions(options))

  return {
    messages: list.data?.messages ?? [],
    // The server refuses a save made against an older list, so two editors never overwrite each other unseen.
    save: async (next: QuickMessageSaveItem[]) => {
      await save.mutateAsync({ messages: next, baseUpdatedAt: list.data?.updatedAt ?? null })
    },
    reset: async () => {
      await reset.mutateAsync()
    },
  }
}
