'use client'

import type { PausableVisitMessageKind, VisitMessageTemplateKey } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetData, VisitStepHandlers } from '@/shared/modules/meetings/conversations/types'

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { useInvalidation } from '@/shared/dal/client/hooks/use-invalidation'
import { useConfirm } from '@/shared/hooks/use-confirm'
import { VISIT_RESEND_CONFIRM } from '@/shared/modules/meetings/conversations/constants/visit-step-copy'
import { applySkip, applyUnskip } from '@/shared/modules/meetings/conversations/lib/visit-sheet-optimistic'
import { useTRPC } from '@/trpc/helpers'

/** The visit sheet's writes. Skip and Undo change the cached sheet at once; the rest settle by refetching. Each rejects after its toast. */
export function useVisitMessageActions(meetingId: string) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { invalidateMeeting } = useInvalidation()
  const sheetKey = trpc.meetingsRouter.conversations.forMeeting.queryKey({ meetingId })
  const [ResendConfirmDialog, confirmResend] = useConfirm(VISIT_RESEND_CONFIRM)

  function settle() {
    void queryClient.invalidateQueries({ queryKey: sheetKey })
    invalidateMeeting({ meetingId })
  }

  async function optimistic(update: (data: VisitSheetData) => VisitSheetData) {
    await queryClient.cancelQueries({ queryKey: sheetKey })
    const previous = queryClient.getQueryData(sheetKey)
    if (previous) {
      queryClient.setQueryData(sheetKey, update(previous))
    }
    return { previous }
  }

  function rollback(context: { previous: VisitSheetData | undefined } | undefined) {
    if (context?.previous) {
      queryClient.setQueryData(sheetKey, context.previous)
    }
  }

  const sendSummary = useMutation(trpc.meetingsRouter.conversations.sendSummary.mutationOptions({
    onSuccess: () => toast.success('Visit summary sent'),
    onError: error => toast.error(error.message),
    onSettled: settle,
  }))
  const skip = useMutation(trpc.meetingsRouter.conversations.skip.mutationOptions({
    onMutate: ({ kind }) => optimistic(data => applySkip(data, kind, new Date())),
    onError: (error, _input, context) => {
      rollback(context)
      toast.error(error.message)
    },
    onSettled: settle,
  }))
  const unskip = useMutation(trpc.meetingsRouter.conversations.unskip.mutationOptions({
    onMutate: ({ kind }) => optimistic(data => applyUnskip(data, kind)),
    onError: (error, _input, context) => {
      rollback(context)
      toast.error(error.message)
    },
    onSettled: settle,
  }))
  const setOverride = useMutation(trpc.meetingsRouter.conversations.setOverride.mutationOptions({
    onSuccess: () => toast.success('Saved for this visit'),
    onError: error => toast.error(error.message),
    onSettled: settle,
  }))
  const clearOverride = useMutation(trpc.meetingsRouter.conversations.clearOverride.mutationOptions({
    onSuccess: () => toast.success('Back to the default text'),
    onError: error => toast.error(error.message),
    onSettled: settle,
  }))

  const handlers: Omit<VisitStepHandlers, 'onEditPhone' | 'onEditEmail'> = {
    onSend: async (mode) => {
      if (mode === 'resend' && !(await confirmResend())) {
        return
      }
      await sendSummary.mutateAsync({ meetingId })
    },
    onSkip: async (kind: PausableVisitMessageKind) => {
      await skip.mutateAsync({ meetingId, kind })
    },
    onUndo: async (kind: PausableVisitMessageKind) => {
      await unskip.mutateAsync({ meetingId, kind })
    },
    onSaveText: async (templateKey: VisitMessageTemplateKey, body: string) => {
      await setOverride.mutateAsync({ meetingId, templateKey, body })
    },
    onResetText: async (templateKey: VisitMessageTemplateKey) => {
      await clearOverride.mutateAsync({ meetingId, templateKey })
    },
  }

  return { handlers, sending: sendSummary.isPending, skipPending: skip.isPending || unskip.isPending, ResendConfirmDialog }
}
