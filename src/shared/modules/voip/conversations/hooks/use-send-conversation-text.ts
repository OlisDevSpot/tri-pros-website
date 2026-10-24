'use client'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useTRPC } from '@/trpc/helpers'

export function useSendConversationText() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()

  return useMutation(trpc.voipRouter.conversations.send.mutationOptions({
    onError: error => toast.error(error.message),
    onSettled: () => {
      void queryClient.invalidateQueries(trpc.voipRouter.conversations.pathFilter())
    },
  }))
}
