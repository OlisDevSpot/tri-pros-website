'use client'

import type { ConversationInput } from '@/shared/modules/voip/conversations/types'

import { skipToken, useQuery } from '@tanstack/react-query'

import { useTRPC } from '@/trpc/helpers'

/** The open conversation, polled every 5 s while the tab is visible (realtime stays in the meeting flow). */
export function useConversation(input: ConversationInput | null) {
  const trpc = useTRPC()
  return useQuery(trpc.voipRouter.conversations.get.queryOptions(input ?? skipToken, { refetchInterval: query => (query.state.status === 'error' ? false : 5000) }))
}
